// Chạy SQL (SQLite dạng WebAssembly) trên cơ sở dữ liệu tạm trong bộ nhớ. Mỗi lần chạy là một cơ sở dữ liệu mới.
importScripts('../../vendor/sql/sql-wasm.js', 'khoa.js');
const ready = initSqlJs({ locateFile: (f) => '../../vendor/sql/' + f }).then((S) => { khoaMay(); return S; });
onmessage = async (e) => {
  const { id, code, setup } = e.data, t0 = performance.now(); let db = null;
  const end = (o) => postMessage({ id, ms: Math.round(performance.now() - t0), ...o });
  try {
    const S = await ready; db = new S.Database();
    try { db.run(setup || ''); } catch (er) { return end({ ok: false, error: 'Lỗi trong tệp dữ liệu (dulieu.sql): ' + er.message }); }
    const tables = db.exec(code).map((t) => ({ cols: t.columns, rows: t.values.slice(0, 500), n: t.values.length }));
    end({ ok: true, tables, changed: db.getRowsModified() });
  } catch (er) { end({ ok: false, error: String(er.message || er) }); } finally { if (db) db.close(); }
};
