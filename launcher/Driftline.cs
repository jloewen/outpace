// Serves the game's files to this computer only and opens it in the default browser. Close the window to stop.
using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Threading;

static class Driftline
{
    static int Main(string[] args)
    {
        string dir = AppDomain.CurrentDomain.BaseDirectory;
        bool quiet = args.Length > 0 && args[0] == "--no-browser";
        Console.Title = "Driftline";
        if (!File.Exists(Path.Combine(dir, "index.html"))) { Console.WriteLine("The game files are missing. Keep Driftline.exe in the same folder as index.html."); Console.ReadKey(); return 1; }
        // The browser keeps your times and settings per address, so 8123 is always tried first
        for (int port = 8123; port < 8133; port++)
        {
            string url = "http://localhost:" + port + "/";
            var server = new HttpListener();
            server.Prefixes.Add(url);
            try { server.Start(); }
            catch (HttpListenerException) { if (Running(url)) { Open(url, quiet); return 0; } continue; }
            Console.WriteLine("Driftline is running at " + url);
            Console.WriteLine("Close this window when you're done playing.");
            Open(url, quiet);
            while (true) { var c = server.GetContext(); ThreadPool.QueueUserWorkItem(delegate { Reply(c, dir); }); }
        }
        Console.WriteLine("Couldn't start: ports 8123 to 8132 are all in use."); Console.ReadKey(); return 1;
    }

    static void Open(string url, bool quiet) { if (!quiet) Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); }

    static bool Running(string url)
    {
        try { using (var w = new WebClient()) return w.DownloadString(url).Contains("<title>Driftline"); }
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
        catch (Exception) { } // the browser went away mid-reply
    }
}
