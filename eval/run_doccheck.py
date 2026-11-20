import json,subprocess,base64,os,sys,glob
from PIL import Image
G=os.path.expandvars(r"%LOCALAPPDATA%\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd")
T=subprocess.run([G,"auth","application-default","print-access-token"],capture_output=True,text=True).stdout.strip()
RULES="Signature: black pen on plain white sheet; jpg/jpeg; file size 10-20 KB; well cropped with no extra white space; fits 6 cm x 2 cm (about 3:1). Source: ICAI_Fnd_Int_Requirements_Jan2027.pdf, page 2."
SYS=f"""You check exam-application photos and signatures against the official rules below.
Rules: {RULES}
Look at the image and the file metadata provided. Size and format come from metadata, not your guess.
Return JSON: {{"doc_type":"photo|signature","pass":bool,"checks":[{{"rule":str,"pass":bool,"observed":str}}],"fix":str|null,"source":str}}"""
for f in sorted(glob.glob(sys.argv[1]+"/signature_*.jpg")):
    im=Image.open(f); meta={"size_kb":round(os.path.getsize(f)/1024,1),"format":"jpg","width":im.width,"height":im.height}
    body={"systemInstruction":{"parts":[{"text":SYS}]},"contents":[{"role":"user","parts":[{"inlineData":{"mimeType":"image/jpeg","data":base64.b64encode(open(f,"rb").read()).decode()}},{"text":f"Check this signature. Metadata: {json.dumps(meta)}"}]}],"generationConfig":{"temperature":0,"responseMimeType":"application/json"}}
    for a in range(5):
        p=subprocess.run(["curl.exe","-s","--max-time","90","-H",f"Authorization: Bearer {T}","-H","Content-Type: application/json","--data-binary","@-","https://aiplatform.googleapis.com/v1/projects/saarthi-buildathon-2026/locations/global/publishers/google/models/gemini-3.8-flash:generateContent"],input=json.dumps(body).encode(),capture_output=True)
        try:
            r=json.loads(json.loads(p.stdout)["candidates"][0]["content"]["parts"][0]["text"]); break
        except Exception: r=None
    print(os.path.basename(f), meta["size_kb"],"KB ->", "PASS" if r and r["pass"] else "FAIL", "|", (r or {}).get("fix"))
