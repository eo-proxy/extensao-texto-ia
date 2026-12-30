$ErrorActionPreference = "Stop"
$assets = Join-Path $PSScriptRoot '../assets'
$edge = Join-Path ${env:ProgramFiles(x86)} 'Microsoft/Edge/Application/msedge.exe'
$folder = New-Item -ItemType Directory -Path (Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString()))
try {
  $svg = [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $assets 'raposa.svg')))
  $page = Join-Path $folder 'icons.html'
  @"
<!doctype html><body><script>
const img = new Image();
img.onload = () => {
  for (const n of [16,32,48,128]) {
    const c = document.createElement("canvas");
    c.width = c.height = n;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#101934";
    ctx.beginPath(); ctx.roundRect(0,0,n,n,n*.22); ctx.fill();
    ctx.drawImage(img,n*.055,n*.055,n*.89,n*.89);
    document.body.append(n+"="+c.toDataURL()+" ");
  }
};
img.src = "data:image/svg+xml;base64,$svg";
</script>
"@ | Set-Content -LiteralPath $page
  $html = (node -e 'process.stdout.write(require("child_process").execFileSync(process.argv[1],["--headless=new","--disable-gpu","--no-first-run","--disable-background-networking","--user-data-dir="+process.argv[2],"--dump-dom","--virtual-time-budget=2000",require("url").pathToFileURL(process.argv[3]).href],{windowsHide:true,timeout:20000}))' $edge "$folder/profile" $page) -join ""
  foreach ($n in 16,32,48,128) {
    if ($html -notmatch "$n=data:image/png;base64,([A-Za-z0-9+/=]+)") { throw "Falha ao renderizar $n" }
    [IO.File]::WriteAllBytes((Join-Path $assets "icon-$n.png"),[Convert]::FromBase64String($Matches[1]))
  }
} finally {
  if ($folder.Parent.FullName -eq [IO.Path]::GetTempPath().TrimEnd('\') -and $folder.Name -match '^[0-9a-f-]{36}$') {
    Remove-Item -LiteralPath $folder.FullName -Recurse -Force -ErrorAction SilentlyContinue
  }
}
