/* 給舊版首頁用：換成最新的首頁。現在的首頁不會載入這個檔案 */
fetch(location.pathname, { cache: 'reload' }).then(() => { let n = 0; try { n = +sessionStorage.fresh || 0; sessionStorage.fresh = n + 1; } catch (e) {} if (n < 2) location.reload(); });
