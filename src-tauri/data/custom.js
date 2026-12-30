window.addEventListener("DOMContentLoaded",()=>{const t=document.createElement("script");t.src="https://www.googletagmanager.com/gtag/js?id=G-W5GKHM0893",t.async=!0,document.head.appendChild(t);const n=document.createElement("script");n.textContent="window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', 'G-W5GKHM0893');",document.body.appendChild(n)});// very important, if you don't know what it is, don't touch it
// 非常重要，不懂代码不要动，这里可以解决80%的问题，也可以生产1000+的bug

// 1. 定义常见下载文件的后缀名，用于判断是否属于下载行为
const DOWNLOAD_EXTS = [
    'pdf', 'zip', 'rar', '7z', 'tar', 'gz', 'apk', 'ipa', 'exe', 'dmg', 'msi',
    'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'csv', 'txt',
    'mp3', 'mp4', 'avi', 'mov', 'jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'
];

// 2. 判断 URL 是否属于下载链接
const isDownloadUrl = (url) => {
    if (!url) return false;
    const cleanUrl = url.split('?')[0].split('#')[0]; // 去掉查询参数和hash
    const ext = cleanUrl.substring(cleanUrl.lastIndexOf('.') + 1).toLowerCase();
    return DOWNLOAD_EXTS.includes(ext);
};

// 3. 判断一个 <a> 元素是否代表下载链接
const isDownloadLink = (aElement) => {
    if (!aElement || !aElement.href) return false;
    // 优先检查元素的 download 属性
    if (aElement.hasAttribute('download')) return true;
    // 其次检查链接地址的后缀
    return isDownloadUrl(aElement.href);
};

// 4. 核心：调用 PakePlus/Tauri 原生接口，在系统默认浏览器中打开 URL
const openInExternalBrowser = (url) => {
    // 确保全局 TauriApi 已开启
    if (window.__TAURI__ && window.__TAURI__.core) {
        // 使用 open_url 命令，让系统默认浏览器打开链接
        window.__TAURI__.core.invoke('open_url', { url: url });
    } else {
        // 如果没有开启 TauriApi，则无法调用原生接口
        console.warn('TauriApi 未开启，无法在系统浏览器中打开链接。请在 PakePlus 配置中勾选 "TauriApi" 开关。');
        // 降级方案：仍然在当前 WebView 中打开，但这很可能不是期望的下载行为
        location.href = url;
    }
};

// 5. 全局点击事件监听器
const hookClick = (e) => {
    const origin = e.target.closest('a');
    const isBaseTargetBlank = document.querySelector('head base[target="_blank"]');
    if (!origin || !origin.href) return;

    // **分支 A：处理下载链接**
    // 拦截所有下载链接的点击，改为在系统浏览器中打开
    if (isDownloadLink(origin)) {
        e.preventDefault(); // 阻止 WebView 的默认导航
        console.log('下载链接，将在系统浏览器中打开:', origin.href);
        openInExternalBrowser(origin.href);
        return; // 处理完毕，退出
    }

    // **分支 B：处理其他 target="_blank" 的普通链接（保持你原来的逻辑）**
    if (origin.target === '_blank' || isBaseTargetBlank) {
        e.preventDefault();
        console.log('处理 _blank 链接:', origin);
        location.href = origin.href; // 仍然在当前 WebView 内跳转
    }
};

// 6. 重写 window.open 方法
window.open = function (url, target, features) {
    console.log('window.open 被调用:', url, target, features);
    // 如果 window.open 的目标也是下载链接，同样用系统浏览器打开
    if (isDownloadUrl(url)) {
        openInExternalBrowser(url);
        return; // 同样不返回任何东西，调用方会得到 undefined
    }
    // 非下载链接保持你原来的行为
    location.href = url;
};

// 7. 注册事件监听器
document.addEventListener('click', hookClick, { capture: true });
