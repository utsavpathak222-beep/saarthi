import https from "node:https";

function check(url) {
  return new Promise((resolve) => {
    let data = "";
    const req = https.get(url, { rejectUnauthorized: false }, (res) => {
      res.on("data", chunk => data += chunk);
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, bodySnippet: data.slice(0, 500) }));
    });
    req.on("error", (e) => {
      resolve({ error: e.message });
    });
  });
}

const result = await check("https://ver6---saarthi-tzmkvprbra-el.a.run.app");
console.log("Status:", result.status);
console.log("Snippet:\n", result.bodySnippet);
