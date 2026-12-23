/*
 * Stash 节点深度检测 Tile 脚本（完整名称版）
 * 风格：#007AFF 科技蓝圆底 + 分层排版
 */
function httpGet(options) {
  const start = Date.now();
  return new Promise((resolve) => {
    $httpClient.get(
      {
        timeout: 5000,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        },
        ...options,
      },
      (err, resp, data) => {
        const ms = Date.now() - start;
        if (err) {
          resolve({ ok: false, status: 0, body: "", ms });
        } else {
          resolve({
            ok: true,
            status: resp ? resp.status : 0,
            body: data || "",
            ms,
          });
        }
      }
    );
  });
}

async function getIPInfo() {
  const res = await httpGet({
    url: "http://ip-api.com/json/?fields=status,countryCode,city,regionName,isp,as,query&lang=zh-CN",
  });
  if (!res.ok || !res.body) {
    return { ip: "获取失败", loc: "未知", asn: "-", isp: "-", ms: res.ms };
  }
  try {
    const info = JSON.parse(res.body);
    const asnMatch = (info.as || "").match(/^(AS\d+)/);
    return {
      ip: info.query || "未知",
      loc: `${info.countryCode || ""} ${info.city || info.regionName || ""}`.trim(),
      asn: asnMatch ? asnMatch[1] : "-",
      isp: info.isp || "-",
      ms: res.ms,
    };
  } catch {
    return { ip: "解析失败", loc: "未知", asn: "-", isp: "-", ms: res.ms };
  }
}

async function checkTrace(url, label) {
  const res = await httpGet({ url });
  if (!res.ok || !res.body) return `${label}❌`;
  const match = res.body.match(/loc=([A-Z]{2})/);
  const loc = match ? match[1] : "";
  const blocked = ["CN", "HK", "MO", "RU", "IR", "KP", "SY", "BY"];
  if (!loc || blocked.includes(loc)) return `${label}❌`;
  return `${label}✅`;
}

async function checkNetflix() {
  const res = await httpGet({ url: "https://www.netflix.com/title/81280792" });
  if (!res.ok) return "Netflix❌";
  if (res.status === 200) return "Netflix✅";
  if (res.status === 404) return "Netflix自制";
  return "Netflix❌";
}

async function checkYouTube() {
  const res = await httpGet({ url: "https://www.youtube.com/premium" });
  if (!res.ok) return "YouTube❌";
  if (res.body.includes("Premium is not available in your country")) {
    return "YouTube❌";
  }
  return "YouTube✅";
}

async function checkTikTok() {
  const res = await httpGet({ url: "https://www.tiktok.com/" });
  if (!res.ok) return "TikTok❌";
  if (res.body.includes("Something went wrong") || res.body.includes("Access Denied")) {
    return "TikTok❌";
  }
  return "TikTok✅";
}

(async () => {
  const [ipInfo, gpt, claude, netflix, youtube, tiktok] = await Promise.all([
    getIPInfo(),
    checkTrace("https://chatgpt.com/cdn-cgi/trace", "ChatGPT"),
    checkTrace("https://claude.ai/cdn-cgi/trace", "Claude"),
    checkNetflix(),
    checkYouTube(),
    checkTikTok(),
  ]);

  const shortIsp =
    ipInfo.isp.length > 15 ? ipInfo.isp.slice(0, 15) + "…" : ipInfo.isp;

  $done({
    title: "节点与解锁",
    content: `${ipInfo.ip} · ${ipInfo.loc} (${ipInfo.ms}ms)\n${ipInfo.asn} · ${shortIsp}\n${gpt} ${claude}\n${netflix} ${youtube} ${tiktok}`,
    icon: "network",
    backgroundColor: "#007AFF",
  });
})();