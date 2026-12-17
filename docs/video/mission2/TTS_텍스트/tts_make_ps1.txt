# 사용법 (PowerShell):
#   $env:TYPECAST_API_KEY = "여기에_키"
#   .\tts_make.ps1 -File .\제1막.txt -VoiceId tc_6afe5f98176d7a1ba4cde0d0 -Out .\out1
#   옵션: -Tempo 0.9 (속도, 기본 1.0)   -Only m05_2.mp3 (한 개만 다시)
# 텍스트 파일 한 줄 = 파일명|대사. 이미 만든 파일은 건너뜁니다.
param([Parameter(Mandatory)][string]$File,[Parameter(Mandatory)][string]$VoiceId,[string]$Out=".\out",
      [double]$Tempo=1.0,[string]$Only="",[string]$Model="ssfm-v30")
if(-not $env:TYPECAST_API_KEY){ throw '먼저 $env:TYPECAST_API_KEY = "키" 를 넣으세요.' }
New-Item -ItemType Directory -Force $Out | Out-Null
Get-Content $File -Encoding UTF8 | Where-Object { $_ -match '\|' } | ForEach-Object {
  $name,$text = $_ -split '\|',2
  if($Only -and $name -ne $Only){ return }
  $path = Join-Path $Out $name
  if((Test-Path $path) -and -not $Only){ Write-Host "건너뜀 $name"; return }
  $body = @{ voice_id=$VoiceId; text=$text; model=$Model; language="kor"
             output=@{ audio_format="mp3"; audio_tempo=$Tempo } } | ConvertTo-Json -Depth 4
  try {
    Invoke-RestMethod -Method Post -Uri "https://api.typecast.ai/v1/text-to-speech" `
      -Headers @{ "X-API-KEY"=$env:TYPECAST_API_KEY } -ContentType "application/json; charset=utf-8" `
      -Body ([Text.Encoding]::UTF8.GetBytes($body)) -OutFile $path
    Write-Host "완료 $name"
  } catch { Write-Host "실패 $name : $($_.Exception.Message)" }
}
