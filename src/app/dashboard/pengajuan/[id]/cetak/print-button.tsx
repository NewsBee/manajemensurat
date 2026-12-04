"use client";
export function PrintButton() { return <button type="button" onClick={() => window.print()} className="print:hidden rounded bg-slate-900 px-4 py-2 text-white">Cetak A4</button>; }
