import AppKit
import CartridgeKit
import WebKit

// GameSession has an injection point for its debug-only offscreen display.
// The production bridge, frame encoder, game and storage API stay intact.
@MainActor enum ConsoleChecks {
    static func installTestClock(_ config: WKWebViewConfiguration) {
        config.preferences.inactiveSchedulingPolicy = .none
        config.userContentController.addUserScript(WKUserScript(source: """
            (() => {
              const queue = new Map()
              let time = 0, id = 0
              Object.defineProperty(document, 'hidden', {value:false})
              Object.defineProperty(document, 'visibilityState', {value:'visible'})
              Object.defineProperty(performance, 'now', {value:()=>time, configurable:true})
              window.requestAnimationFrame = f => { queue.set(++id, f); return id }
              window.cancelAnimationFrame = n => queue.delete(n)
              window.errors = []
              window.events = []
              window.addEventListener('error', e => errors.push(e.message || 'loading error'))
              window.addEventListener('unhandledrejection', e => errors.push(String(e.reason)))
              for (const e of ['teleos:close','teleos:resume','teleos:suspend','pagehide']) {
                window.addEventListener(e, () => events.push(e))
              }
              window.hasFrame = () => queue.size > 0
              window.displayTicks = n => {
                while(n>0){
                  const step=Math.min(n,4)
                  time+=1000*step/60
                  n-=step
                  for(const [k,fn] of [...queue]){
                    queue.delete(k)
                    fn(time)
                  }
                }
                return errors.join(' / ')
              }
              // Keep the actual audio context running. Mute its output in
              // this disposable test document, even on a user's desktop.
              window.audioContexts = []
              window.AudioContext = new Proxy(window.AudioContext, {construct(Base,args) {
                const ctx = Reflect.construct(Base,args)
                const mute = ctx.createGain()
                mute.gain.value=0
                mute.connect(ctx.destination)
                Object.defineProperty(ctx,'destination',{value:mute})
                audioContexts.push(ctx)
                return ctx
              }})
            })()
            """, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }
}
struct Step: Decodable {
    let masks: [Int]
    let n: Int
}
struct Chunk: Decodable {
    let name: String
    let steps: [Step]
}
struct Tape: Decodable {
    let slot: String
    let chunks: [Chunk]
}
func require(_ yes: Bool, _ text: String) throws {
    if !yes { throw CartridgeError(text) }
}
@MainActor final class Check {
    let manifest: URL
    let out: URL
    let window: NSWindow
    var errors = [String]()
    var controllers = false
    let motors = (0...3).map { RumbleDevice($0 % 2 == 0 ? .switchPro : .system) }
    var pulses = [RumbleEffect]()
    let none = [0,0,0,0]

    init() {
        manifest = URL(fileURLWithPath: CommandLine.arguments[2]).standardizedFileURL
        out = URL(fileURLWithPath: CommandLine.arguments[3], isDirectory:true)
        window = NSWindow(contentRect: NSRect(x:-3600,y:-2100,width:1280,height:720), styleMask:.borderless, backing:.buffered, defer:false)
        window.isReleasedWhenClosed = false
        window.isExcludedFromWindowsMenu = true
    }
    func frames(_ masks:[Int]) -> [GamepadFrame?] {
        masks.enumerated().map { i,bits in
            let switched = i % 2 == 0
            let codes = [14,15,12,13,switched ? 1:0,switched ? 0:1,2,3,4,5,6,8,9]
            var state = PadState()
            for (k,code) in codes.enumerated() where (bits & (1 << k)) != 0 { state.buttons[code] = 1 }
            return GamepadFrame(index:i, id: "Test pad \(i)", state:state, switchLayout:switched, rumble:motors[i])
        }
    }
    func js(_ v:WKWebView,_ source:String) async throws -> Any? {
        if !errors.isEmpty { throw CartridgeError(errors.joined(separator:" / ")) }
        return try await v.evaluateJavaScript(source)
    }
    func check(_ v:WKWebView,_ source:String) async throws {
        let flag = try await js(v,source)
        try require(flag as? Bool == true, "JS check failed \(source) — \(String(describing:flag))")
    }
    func wait(_ description:String, _ condition:()->Bool) async throws {
        for _ in 0..<600 {
            if condition(){return}
            if !errors.isEmpty {break}
            try await Task.sleep(nanoseconds:25_000_000)
        }
        throw CartridgeError("Waiting on \(description) \(errors)")
    }
    func waitForPage(_ v:WKWebView, _ expression:String) async throws {
        for _ in 0..<500 {
            if try await js(v, expression) as? Bool == true { return }
            try await Task.sleep(nanoseconds: 20_000_000)
        }
        throw CartridgeError("Timed out waiting for " + expression)
    }
    func tick(_ s:GameSession, _ masks:[Int], _ n:Int) async throws {
        s.input(frames(masks))
        let issues = try await js(s.view, "displayTicks(\(n))")
        try require(issues as? String == "", "Display issue \(String(describing:issues))")
    }
    func shot(_ s:GameSession, _ tag:String) async throws {
        guard let url = try await js(s.view,"document.querySelector('canvas').toDataURL()") as? String,
              let png = Data(base64Encoded:String(url.dropFirst(22))),png.count>10000 else {
            throw CartridgeError("Missing game image \(tag)")
        }
        try png.write(to:out.appendingPathComponent(tag+".png"))
    }
    func save(_ s:GameSession,_ key:String,_ name:String) async throws {
        #if TELEOS_SAVES
        // Use the public read API. The campaign decoder turns numeric dialogue
        // roles back into seat numbers when a portable payload is loaded.
        let value = try await s.view.callAsyncJavaScript("""
            const record = (await TeleOS.saves.read(1)).entry
            if (!record || record.schema !== 1 || localStorage.getItem(key) !== null) return null
            return JSON.stringify(record.payload, (k, v) =>
                k === 'role' && typeof v === 'string' && /^[0-3]$/.test(v) ? Number(v) : v)
            """, arguments:["key":key], in:nil, contentWorld:.page)
        #else
        let value = try await js(s.view,"localStorage.getItem('\(key)')")
        #endif
        guard let json = value as? String else {
            throw CartridgeError("Missing \(name) checkpoint")
        }
        try Data(json.utf8).write(to:out.appendingPathComponent(name+".json"))
    }
    func tap(_ s:GameSession,_ key:Int) async throws {
        try await tick(s, [key,0,0,0],1)
        try await tick(s, none,1)
    }
    func readLog(_ game:Cartridge) async throws {
        let log = LogReader(game:game)
        window.contentView?.addSubview(log.view)
        log.view.frame = NSRect(x:0,y:0,width:1024,height:720)
        defer { log.close() }
        log.reload()
        try await wait("log navigation"){ !log.loading }
        try require(log.error == nil, log.error ?? "Log load error")
        try await check(log.view, """
            document.querySelectorAll('section').length>10 &&
            !('TeleOS' in window) && localStorage.length===0 &&
            document.querySelectorAll('details[open]').length===0 &&
            document.images.length>=5 && Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)
            """)
        print("PASS isolated TeleOS LogReader, hidden solutions and local images")
    }

    func run() async throws {
        let game=try Cartridge(at:manifest)
        let tape=try JSONDecoder().decode(Tape.self,from:Data(contentsOf:out.appendingPathComponent("inputs.json")))
        try require(game.id=="games.splitstone" && game.title=="Splitstone" && game.players==1...4 &&
                    game.icon != nil && game.managed && !game.allowHTTPS && game.logURL != nil, "Manifest fields")
        print("PASS CartridgeKit",game.startURL,game.version ?? "?", game.updated ?? "?")
        let store = WKWebsiteDataStore.nonPersistent()
        #if TELEOS_SAVES
        let folder = out.appendingPathComponent("pilot-" + UUID().uuidString, isDirectory:true)
        try FileManager.default.createDirectory(at:folder,withIntermediateDirectories:false)
        defer { try? FileManager.default.removeItem(at:folder) }
        let s = try GameSession(game:game,frames:frames(none),immersive:false,store:store,
                                profile:SaveProfile(root:folder))
        #else
        let s = try GameSession(game:game,frames:frames(none),immersive:false,store:store)
        #endif
        s.showHome = { [weak self] players in self?.controllers=players }
        s.failed = { [weak self] message in self?.errors.append(message) }
        s.playRumble = { [weak self] _,_,effect,complete in
            self?.pulses.append(effect)
            complete(true)
        }
        window.contentView?.addSubview(s.view)
        s.view.frame = NSRect(x:0,y:0,width:1280,height:720)
        window.orderBack(nil)
        s.load()
        try await wait("session navigation"){ s.ready }
        try await waitForPage(s.view,"window.hasFrame()")
        try await check(s.view,"location.protocol==='teleos:' && TeleOS.maxPlayers===4 && localStorage.length===0")
        try await tick(s,none,1)
        try await waitForPage(s.view,"audioContexts.length===1 && audioContexts[0].state==='running' && audioContexts[0].currentTime>0")
        print("PASS title audio before the first controller input")
        try await shot(s,"title")
        s.setImmersive(true)
        try await check(s.view,"TeleOS.fullscreen && document.getElementById('import').disabled")
        s.setImmersive(false)
        try await check(s.view,"!TeleOS.fullscreen && !document.getElementById('import').disabled")
        print("PASS fullscreen file guard")
        for chunk in tape.chunks {
            for step in chunk.steps { try await tick(s,step.masks,step.n) }
            try await shot(s,chunk.name)
            print("Reached",chunk.name)
            if chunk.name=="credits" {
                try await save(s,tape.slot,"encore")
            }
            if chunk.name=="junction" {
                s.suspend()
                try await waitForPage(s.view,"TeleOS.suspended && events.includes('teleos:suspend')")
                try await readLog(game)
                let held = [16|32|512|4096,32,16,0]
                s.resume(frames:frames(held))
                try await waitForPage(s.view,"!TeleOS.suspended && events.includes('teleos:resume')")
                try await save(s,tape.slot,"braced")
                try await tick(s,held,1)
                try await tick(s,none,5)
                try await shot(s,"resumed")
                try await tick(s,[4096,0,0,0],1)
                print("PASS suspend, separate reader and held-button resume")
            }
        }
        try await save(s,tape.slot,"ending")
        try await check(s.view,"audioContexts.length===1 && audioContexts[0].state==='running' && errors.length===0")
        try require(!pulses.isEmpty && pulses.allSatisfy {
            $0.weakMagnitude<=0.16 && $0.strongMagnitude<=0.08 && $0.duration<=48
        }, "Expected low, time-bounded output")
        print("PASS one audio clock and",pulses.count,"small controller requests. No hardware output.")
        // Return to camp and open Players using only the first controller.
        try await tap(s,16)
        try await tap(s,4096)
        // Left from Return wraps to TeleOS controllers, the last available item.
        try await tap(s,1)
        try await tap(s,16)
        try await wait("controller manager"){controllers}
        let doc = s.view
        var closed = false
        s.close{closed=true}
        try await wait("close"){closed}
        try await check(doc,"events.includes('teleos:close') && events.includes('pagehide') && !errors.length")
        print("PASS native controller manager request and final synchronous close")
        window.orderOut(nil)
    }
}

@main struct Runner {
    @MainActor static func main() {
        setbuf(stdout,nil)
        let app = NSApplication.shared
        app.setActivationPolicy(.prohibited)
        Task { @MainActor in
            do { try await Check().run();exit(0) }
            catch { print("Native test failed:",error);exit(1) }
        }
        app.run()
    }
}
