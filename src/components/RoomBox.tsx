"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { cleanRoom, newRoomCode } from "@/lib/remote";

export default function RoomBox() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const valid = cleanRoom(code);
  return (
    <section className="mt-8 rounded-2xl border border-slate-700 bg-slate-900 p-5 text-center">
      <h2 className="text-xl font-bold">👥 Juega con amigos</h2>
      <p className="mt-1 text-sm text-slate-400">Crea una sala y comparte el código, o entra con el de un amigo.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button className="rounded-lg bg-emerald-500 px-5 py-2 font-semibold text-slate-950"
          onClick={() => router.push(`/sala/${newRoomCode()}`)}>Crear sala</button>
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={8}
          placeholder="CÓDIGO" className="w-32 rounded-lg bg-slate-800 p-2 text-center tracking-widest"
          onKeyDown={(e) => e.key === "Enter" && valid && router.push(`/sala/${valid}`)} />
        <button disabled={!valid} className="rounded-lg bg-slate-700 px-5 py-2 disabled:opacity-40"
          onClick={() => valid && router.push(`/sala/${valid}`)}>Entrar</button>
      </div>
    </section>
  );
}
