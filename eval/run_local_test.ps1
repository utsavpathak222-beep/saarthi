$proc = Start-Process -FilePath ".venv\Scripts\python.exe" -ArgumentList "-m uvicorn main:app --port 8085" -PassThru
Start-Sleep -Seconds 3
node eval/test_local_browser.mjs
$code = $LASTEXITCODE
Stop-Process -Id $proc.Id -Force
exit $code
