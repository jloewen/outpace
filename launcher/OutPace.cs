// Runs OutPace in a window of its own: fullscreen, with its own icon and taskbar button, no tabs or address bar.
// It serves the game's files to this computer only and shows them with the Edge engine that comes with Windows, in a separate profile.
// Closing the window ends everything. Build with launcher\build.ps1.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;

// Who it is, for Windows and for virus checkers: a program that says nothing about itself looks worse than it is
[assembly: AssemblyTitle("OutPace")]
[assembly: AssemblyProduct("OutPace")]
[assembly: AssemblyDescription("Opens the game OutPace in a window of its own")]
[assembly: AssemblyCompany("jloewen")]
[assembly: AssemblyCopyright("jloewen, github.com/jloewen/outpace")]
[assembly: AssemblyVersion("1.1.0.0")]
[assembly: AssemblyFileVersion("1.1.0.0")]

static class OutPace
{
    const string Name = "OutPace", AppId = "OutPace.Game";

    [STAThread]
    static int Main(string[] args)
    {
        string dir = AppDomain.CurrentDomain.BaseDirectory; bool windowed = Array.IndexOf(args, "--windowed") >= 0, serveOnly = Array.IndexOf(args, "--no-browser") >= 0;
        if (!File.Exists(Path.Combine(dir, "index.html"))) { Tell("The game files are missing. Unzip the whole project and keep OutPace.exe in the same folder as index.html."); return 1; }
        bool first; using (var one = new Mutex(true, "Driftline.Launcher", out first))
        {
            if (!first) { IntPtr w = FindWindow(null, Name); if (w != IntPtr.Zero) { ShowWindow(w, 9); SetForegroundWindow(w); } else if (FindWindow(null, "Driftline") != IntPtr.Zero) Tell("An older version, Driftline, is still open. Close it, then start OutPace again. That way your times and settings come along."); return 0; }
            // Times and settings are kept per address, so 8123 is always tried first
            string url = null; for (int port = 8123; port < 8133 && url == null; port++)
            {
                string at = "http://localhost:" + port + "/"; var server = new HttpListener(); server.Prefixes.Add(at);
                try { server.Start(); } catch (HttpListenerException) { if (Running(at)) url = at; continue; }
                url = at; var t = new Thread(delegate () { while (true) { var c = server.GetContext(); ThreadPool.QueueUserWorkItem(delegate { Reply(c, dir); }); } }); t.IsBackground = true; t.Start();
            }
            if (url == null) { Tell("Couldn't start: ports 8123 to 8132 are all in use."); return 1; }
            if (serveOnly) { Thread.Sleep(Timeout.Infinite); return 0; }
            string engine = Engine();
            if (engine == null) { Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); Tell("Microsoft Edge wasn't found, so OutPace opened in your browser instead.\n\nClick OK when you're done playing."); return 0; }
            Play(engine, url + "?app", windowed); return 0;
        }
    }

    static void Tell(string text) { MessageBox.Show(text, Name); }

    static string Engine()
    {
        foreach (var root in new[] { Environment.SpecialFolder.ProgramFilesX86, Environment.SpecialFolder.ProgramFiles, Environment.SpecialFolder.LocalApplicationData })
            foreach (var exe in new[] { @"Microsoft\Edge\Application\msedge.exe", @"Google\Chrome\Application\chrome.exe" }) { string p = Path.Combine(Environment.GetFolderPath(root), exe); if (File.Exists(p)) return p; }
        return null;
    }

    static void Play(string engine, string url, bool windowed)
    {
        // The game was called Driftline first. The folder and the lock keep that name, so that saves from then are still there
        string profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Driftline", "Window");
        var p = Process.Start(new ProcessStartInfo(engine, "--app=" + url + " --user-data-dir=\"" + profile + "\" --no-first-run --no-default-browser-check --hide-crash-restore-bubble --disable-background-mode --autoplay-policy=no-user-gesture-required --force_high_performance_gpu --edge-skip-compat-layer-relaunch " + (windowed ? "--window-size=1280,800" : "--start-fullscreen")) { UseShellExecute = false });
        string me = Application.ExecutablePath; Icon big = Icon.ExtractAssociatedIcon(me), small = new Icon(big, 16, 16); var dressed = new HashSet<IntPtr>(); var clock = Stopwatch.StartNew(); long seen = 0; bool any = false, ours = true;
        // Dress the window as OutPace, then wait for it to go away
        while (true)
        {
            if (p.HasExited) { var next = any ? null : Heir(); if (next == null) { if (any || clock.ElapsedMilliseconds > 15000) break; Thread.Sleep(50); continue; } p = next; ours = false; }
            var mine = Windows(p.Id); foreach (var w in mine)
            {
                if (dressed.Add(w)) Brand(w, me);
                if (SendMessage(w, 0x7F, (IntPtr)1, IntPtr.Zero) != big.Handle) { SendMessage(w, 0x80, (IntPtr)1, big.Handle); SendMessage(w, 0x80, (IntPtr)0, small.Handle); }
            }
            if (mine.Count > 0) { any = true; seen = clock.ElapsedMilliseconds; }
            else if (any ? clock.ElapsedMilliseconds - seen > 1500 : clock.ElapsedMilliseconds > 60000) break;
            Thread.Sleep(any ? 400 : 30);
        }
        // Give it time to save, then make sure nothing is left running. Only the copy started above, never the player's own browser
        try { if (!p.WaitForExit(8000) && ours) p.Kill(); } catch (Exception) { }
        GC.KeepAlive(big); GC.KeepAlive(small);
    }

    // The engine sometimes hands over to another process of its own as it starts. Follow the game's window there
    static Process Heir()
    {
        IntPtr w = FindWindow("Chrome_WidgetWin_1", Name); uint pid; if (w == IntPtr.Zero) return null; GetWindowThreadProcessId(w, out pid); try { return Process.GetProcessById((int)pid); } catch (ArgumentException) { return null; }
    }

    static List<IntPtr> Windows(int pid)
    {
        var l = new List<IntPtr>(); EnumWindows(delegate (IntPtr w, IntPtr _) { uint o; GetWindowThreadProcessId(w, out o); if (o == pid && IsWindowVisible(w) && GetWindow(w, 4) == IntPtr.Zero && GetWindowTextLength(w) > 0) l.Add(w); return true; }, IntPtr.Zero); return l;
    }

    // Its own taskbar button, name and icon, rather than sharing the browser's. Pinning it pins the game
    static void Brand(IntPtr w, string exe)
    {
        try
        {
            var iid = typeof(IPropertyStore).GUID; IPropertyStore s; if (SHGetPropertyStoreForWindow(w, ref iid, out s) != 0) return;
            foreach (var kv in new[] { new KeyValuePair<uint, string>(2, "\"" + exe + "\""), new KeyValuePair<uint, string>(4, Name), new KeyValuePair<uint, string>(3, exe + ",0"), new KeyValuePair<uint, string>(5, AppId) })
            { var k = new Key { set = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"), id = kv.Key }; var v = new Value { type = 31, text = Marshal.StringToCoTaskMemUni(kv.Value) }; s.SetValue(ref k, ref v); Marshal.FreeCoTaskMem(v.text); }
            s.Commit(); Marshal.ReleaseComObject(s);
        }
        catch (Exception) { } // looks only; the game runs either way
    }

    static bool Running(string url)
    {
        try { using (var w = new WebClient()) return w.DownloadString(url).Contains("<title>OutPace"); }
        catch (WebException) { return false; }
    }

    static void Reply(HttpListenerContext c, string dir)
    {
        try
        {
            string name = Path.GetFileName(c.Request.Url.LocalPath); if (name == "") name = "index.html"; // file names only, so nothing outside this folder can be read
            string ext = Path.GetExtension(name).ToLowerInvariant(), type = ext == ".html" ? "text/html; charset=utf-8" : ext == ".js" ? "text/javascript; charset=utf-8" : null, file = Path.Combine(dir, name);
            if (type != null && File.Exists(file)) { byte[] b = File.ReadAllBytes(file); c.Response.ContentType = type; c.Response.Headers.Add("Cache-Control", "no-store"); c.Response.ContentLength64 = b.Length; c.Response.OutputStream.Write(b, 0, b.Length); }
            else c.Response.StatusCode = 404;
            c.Response.Close();
        }
        catch (Exception) { } // the window went away mid-reply
    }

    delegate bool Each(IntPtr w, IntPtr l);
    [DllImport("user32.dll")] static extern bool EnumWindows(Each f, IntPtr l);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr w, out uint pid);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr w);
    [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr w, uint how);
    [DllImport("user32.dll")] static extern int GetWindowTextLength(IntPtr w);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindow(string c, string title);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr w, int how);
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr w);
    [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr w, uint m, IntPtr a, IntPtr b);
    [DllImport("shell32.dll")] static extern int SHGetPropertyStoreForWindow(IntPtr w, ref Guid iid, out IPropertyStore s);
    [StructLayout(LayoutKind.Sequential, Pack = 4)] struct Key { public Guid set; public uint id; }
    [StructLayout(LayoutKind.Sequential)] struct Value { public ushort type, a, b, c; public IntPtr text, more; }
    [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IPropertyStore { void GetCount(out uint n); void GetAt(uint n, out Key k); void GetValue(ref Key k, out Value v); void SetValue(ref Key k, ref Value v); void Commit(); }
}
