(() => {
  "use strict";
  const root = document.documentElement;
  const language = document.querySelector("#language");
  const theme = document.querySelector("#theme");
  const copy = document.querySelector("#copy");
  const status = document.querySelector('[role="status"]');
  const address = document.querySelector("#address");
  const email = ["chaoz.ai", "icloud.com"].join("@");
  address.href = document.querySelector("#email").href = "mailto:" + email;
  address.textContent = email;
  document.querySelector("time").textContent = new Date().getFullYear();

  function save(key, value) {
    try { localStorage.setItem(key, value); } catch {}
  }

  const zh = () => root.lang === "zh-CN";
  const dark = () => root.dataset.theme === "dark";

  function updateLabels() {
    document.title = zh() ? "Chao Zhao — 大模型训练系统" : "Chao Zhao — Training Systems";
    language.setAttribute("aria-label", zh() ? "Switch to English" : "切换到中文");
    theme.setAttribute("aria-label", dark()
      ? (zh() ? "切换到浅色模式" : "Switch to light mode")
      : (zh() ? "切换到深色模式" : "Switch to dark mode"));
    copy.title = zh() ? "复制邮箱" : "Copy email address";
    copy.setAttribute("aria-label", copy.title);
    status.textContent = "";
  }

  language.addEventListener("click", () => {
    root.lang = zh() ? "en" : "zh-CN";
    save("lang", zh() ? "zh" : "en");
    updateLabels();
  });
  theme.addEventListener("click", () => {
    root.dataset.theme = dark() ? "light" : "dark";
    save("theme", root.dataset.theme);
    updateLabels();
    drawSurface();
  });

  let notice;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(email);
      status.textContent = zh() ? "已复制" : "Copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      status.textContent = zh() ? "请手动复制" : "Copy manually";
    }
    clearTimeout(notice);
    notice = setTimeout(() => { status.textContent = ""; }, 2500);
  });
  copy.hidden = !navigator.clipboard;
  updateLabels();
  document.querySelector(".controls").hidden = false;

  // A synthetic, two-parameter loss function. Draw it once per color scheme.
  function loss(u, v) {
    const hill = (x, y) => Math.exp(-x * x - y * y);
    return 190 * hill((u - .31 + .34 * v) / .39, (v + .21) / .47)
      + 76 * hill((u + .58 - .18 * v) / .41, (v + .26) / .4)
      + 54 * hill((u + .27) / .44, (v - .78) / .32)
      + 42 * hill((u - .89) / .39, (v - .69) / .48)
      - 59 * hill((u + .13) / .35, (v - .24) / .36);
  }

  function project(u, v) {
    return [300 + u * 218 - v * 78, 236 + v * 96 + u * 35 - loss(u, v)];
  }

  function drawSurface() {
    const canvas = document.querySelector(".landscape");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const paper = getComputedStyle(root).getPropertyValue("--paper");
    const ink = dark() ? "#93bdff" : "#1d57ae";
    ctx.setTransform(canvas.width / 600, 0, 0, canvas.height / 400, 0, 0);
    ctx.clearRect(0, 0, 600, 400);

    // Paint the far edge first. Each new slice masks the lines behind it.
    const rows = 72, columns = 64;
    for (let i = 0; i <= rows; ++i) {
      const v = i * 2 / rows - 1;
      const fade = Math.min(1, (1 - Math.abs(v)) * 4);
      const edge = ctx.createLinearGradient(project(-1, v)[0], 0, project(1, v)[0], 0);
      edge.addColorStop(0, ink + "00");
      edge.addColorStop(.21, ink);
      edge.addColorStop(.76, ink);
      edge.addColorStop(1, ink + "00");
      ctx.strokeStyle = edge;
      if (i) {
        ctx.beginPath();
        for (let j = 0; j <= columns; ++j) {
          const u = j * 2 / columns - 1;
          ctx.moveTo(...project(u, v - 2 / rows));
          ctx.lineTo(...project(u, v));
        }
        ctx.globalAlpha = .52 * fade;
        ctx.lineWidth = .78;
        ctx.stroke();
      }
      const slice = new Path2D();
      for (let j = 0; j <= columns * 4; ++j) {
        const point = project(j / (columns * 2) - 1, v);
        if (!j) slice.moveTo(...point);
        else slice.lineTo(...point);
      }
      const mask = new Path2D(slice);
      mask.lineTo(project(1, v)[0], 400);
      mask.lineTo(project(-1, v)[0], 400);
      ctx.globalAlpha = 1;
      ctx.fillStyle = paper;
      ctx.fill(mask);
      ctx.lineWidth = .9;
      ctx.globalAlpha = .83 * fade;
      ctx.stroke(slice);
    }

    // Follow the negative gradient in parameter space, then project the path.
    const path = [];
    let u = .33, v = -.14;
    for (let n = 0; n < 31; n++) {
      path.push(project(u, v));
      const du = loss(u + .001, v) - loss(u - .001, v);
      const dv = loss(u, v + .001) - loss(u, v - .001);
      const norm = Math.hypot(du, dv);
      if (norm < .01) break;
      u -= .017 * du / norm;
      v -= .017 * dv / norm;
    }
    ctx.globalAlpha = 1;
    ctx.beginPath();
    path.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = paper;
    ctx.lineWidth = 4.2;
    ctx.stroke();
    ctx.strokeStyle = ctx.fillStyle = dark() ? "#ff9773" : "#cc4828";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = paper;
    for (const i of [0, 8, 16, 24, path.length - 1]) {
      if (!path[i]) continue;
      ctx.beginPath();
      ctx.arc(...path[i], i === path.length - 1 ? 6.2 : 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  drawSurface();
})();
