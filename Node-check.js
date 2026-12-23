/*
 * Stash 落地 IP 与 AI/流媒体解锁检测 Tile 脚本
 * 风格：#007AFF 科技蓝圆底 + 精简三行排版
 */
function httpGet(options) {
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
        if (err) {
          resolve({ ok: false, status: 0, body: "" });
        } else {
          resolve({
            ok: true,
            status: resp ? resp.status : 0,
            body: data || "",
          });
        }
      }
    );
  });
}

async function getIPInfo() {
  const res = await httpGet({ url: "http://ip-api.com/json/?lang=zh-CN" });
  if (!res.ok || !res.body) return { ip: "获取失败", loc: "未知", isp: "-" };
  try {
    const info = JSON.parse(res.body);
    return {
      ip: info.query || "未知",
      loc: `${info.countryCode || ""} ${info.city || info.regionName || ""}`.trim(),
      isp: info.isp || info.org || "-",
    };
  } catch {
    return { ip: "解析失败", loc: "未知", isp: "-" };
  }
}

async function checkChatGPT() {
  const res = await httpGet({ url: "https://chatgpt.com/cdn-cgi/trace" });
  if (!res.ok || !res.body) return "GPT ❌";
  const match = res.body.match(/loc=([A-Z]{2})/);
  const loc = match ? match[1] : "";
  // 常见不支持地区简单过滤
  const blocked = ["CN", "HK", "MO", "RU", "IR", "KP", "SY", "BY"];
  if (!loc || blocked.includes(loc)) return `GPT ❌`;
  return `GPT ✅`;
}

async function checkNetflix() {
  const res = await httpGet({ url: "https://www.netflix.com/title/81280792" });
  if (!res.ok) return "NF ❌";
  if (res.status === 200) return "NF ✅";
  if (res.status === 404) return "NF 仅自制";
  return "NF ❌";
}

async function checkYouTube() {
  const res = await httpGet({ url: "https://www.youtube.com/premium" });
  if (!res.ok) return "YT ❌";
  if (res.body.includes("Premium is not available in your country")) {
    return "YT ❌";
  }
  return "YT ✅";
}

(async () => {
  const [ipInfo, gpt, nf, yt] = await Promise.all([
    getIPInfo(),
    checkChatGPT(),
    checkNetflix(),
    checkYouTube(),
  ]);

  // 缩短过长的运营商名称，防止卡片换行太乱
  const shortIsp =
    ipInfo.isp.length > 18 ? ipInfo.isp.slice(0, 18) + "…" : ipInfo.isp;

  $done({
    title: "节点与解锁",
    content: `IP：${ipInfo.ip}  (${ipInfo.loc})\nISP：${shortIsp}\n${gpt}   ${nf}   ${yt}`,
    icon: "network",
    backgroundColor: "#007AFF",
  });
})();