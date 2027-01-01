# LifeOS Lightweight Local Sync Server (Built-in Windows HttpListener — 0 extra installs)
# Serves the ~0.9 MB compiled Dashboard from .\app\ and syncs .\lifeos-data.json on http://127.0.0.1:48271/

$ErrorActionPreference = "SilentlyContinue"

$createdNew = $false
$mutex = New-Object System.Threading.Mutex($true, "Local\LifeOSLocalServerMutex", [ref]$createdNew)
if (-not $createdNew) { exit 0 }

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$appDir = Join-Path $scriptDir "app"
$dataFile = Join-Path $scriptDir "lifeos-data.json"
$port = 48271
$prefix = "http://127.0.0.1:$port/"

$mimeTypes = @{
    ".html"        = "text/html; charset=utf-8"
    ".js"          = "application/javascript; charset=utf-8"
    ".mjs"         = "application/javascript; charset=utf-8"
    ".css"         = "text/css; charset=utf-8"
    ".json"        = "application/json; charset=utf-8"
    ".webmanifest" = "application/manifest+json; charset=utf-8"
    ".svg"         = "image/svg+xml"
    ".png"         = "image/png"
    ".jpg"         = "image/jpeg"
    ".jpeg"        = "image/jpeg"
    ".ico"         = "image/x-icon"
    ".woff2"       = "font/woff2"
    ".woff"        = "font/woff"
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($prefix)
try {
    $listener.Start()
} catch {
    exit 1
}

try {
    while ($listener.IsListening) {
        $ctx = $listener.GetContext()
        $req = $ctx.Request
        $res = $ctx.Response

        try {
            $urlPath = $req.Url.AbsolutePath

            if ($urlPath -eq "/api/open-widget" -and $req.HttpMethod -eq "POST") {
                $vbs = Join-Path $scriptDir "Launch-Widget-Silent.vbs"
                if (Test-Path $vbs) {
                    Start-Process -FilePath "wscript.exe" -ArgumentList "`"$vbs`""
                }
                $res.ContentType = "application/json; charset=utf-8"
                $res.StatusCode = 200
                $bytes = [System.Text.Encoding]::UTF8.GetBytes('{"ok":true}')
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
            } elseif ($urlPath -eq "/api/state") {
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-store")

                if ($req.HttpMethod -eq "GET") {
                    if (-not (Test-Path $dataFile)) {
                        $res.StatusCode = 404
                        $bytes = [System.Text.Encoding]::UTF8.GetBytes('{"ok":false,"missing":true}')
                        $res.OutputStream.Write($bytes, 0, $bytes.Length)
                    } else {
                        $raw = [System.IO.File]::ReadAllText($dataFile, [System.Text.Encoding]::UTF8)
                        $bytes = [System.Text.Encoding]::UTF8.GetBytes($raw)
                        $res.StatusCode = 200
                        $res.OutputStream.Write($bytes, 0, $bytes.Length)
                    }
                } elseif ($req.HttpMethod -eq "POST") {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()
                    if ($body -and $body.TrimStart().StartsWith("{")) {
                        $tmp = "$dataFile.tmp"
                        $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
                        [System.IO.File]::WriteAllText($tmp, $body, $utf8NoBom)
                        Move-Item -Path $tmp -Destination $dataFile -Force
                        $res.StatusCode = 200
                        $bytes = [System.Text.Encoding]::UTF8.GetBytes('{"ok":true}')
                        $res.OutputStream.Write($bytes, 0, $bytes.Length)
                    } else {
                        $res.StatusCode = 400
                        $bytes = [System.Text.Encoding]::UTF8.GetBytes('{"ok":false}')
                        $res.OutputStream.Write($bytes, 0, $bytes.Length)
                    }
                } else {
                    $res.StatusCode = 405
                }
            } else {
                $relPath = $urlPath.TrimStart("/")
                if ([string]::IsNullOrEmpty($relPath)) { $relPath = "index.html" }
                $relPath = $relPath -replace "/", "\"
                $fullPath = [System.IO.Path]::GetFullPath((Join-Path $appDir $relPath))

                if (-not $fullPath.StartsWith([System.IO.Path]::GetFullPath($appDir), [System.StringComparison]::OrdinalIgnoreCase)) {
                    $res.StatusCode = 403
                } elseif (Test-Path $fullPath -PathType Leaf) {
                    $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
                    $res.ContentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
                    $bytes = [System.IO.File]::ReadAllBytes($fullPath)
                    $res.StatusCode = 200
                    $res.ContentLength64 = $bytes.Length
                    $res.OutputStream.Write($bytes, 0, $bytes.Length)
                } else {
                    # SPA fallback to index.html
                    $indexPath = Join-Path $appDir "index.html"
                    if (Test-Path $indexPath) {
                        $res.ContentType = "text/html; charset=utf-8"
                        $bytes = [System.IO.File]::ReadAllBytes($indexPath)
                        $res.StatusCode = 200
                        $res.ContentLength64 = $bytes.Length
                        $res.OutputStream.Write($bytes, 0, $bytes.Length)
                    } else {
                        $res.StatusCode = 404
                    }
                }
            }
        } catch {
            $res.StatusCode = 500
        } finally {
            try { $res.OutputStream.Close() } catch {}
            try { $res.Close() } catch {}
        }
    }
} finally {
    try { $listener.Stop(); $listener.Close() } catch {}
    if ($null -ne $mutex) {
        $mutex.ReleaseMutex() | Out-Null
        $mutex.Dispose()
    }
}
