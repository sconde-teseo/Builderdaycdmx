"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { cleanRoom, newRoomCode } from "@/lib/remote";

export default function RoomBox() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const valid = cleanRoom(code);
  return (
    <section className="glass mx-auto max-w-xl rounded-3xl p-6 text-center">
      <p className="text-sm text-slate-400">Crea una sala y comparte el código, o entra con el de un amigo.</p>
      <button className="btn-grad mt-5 w-full rounded-xl py-3 text-lg"
        onClick={() => router.push(`/sala/${newRoomCode()}`)}>Crear sala</button>
      <div className="my-4 flex items-center gap-3 text-xs text-slate-500">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/15" />o
        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/15" />
      </div>
      <div className="flex justify-center gap-2">
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={8}
          placeholder="CÓDIGO" className="glass w-36 rounded-xl p-3 text-center tracking-widest outline-none focus:border-emerald-400/60"
          onKeyDown={(e) => e.key === "Enter" && valid && router.push(`/sala/${valid}`)} />
        <button disabled={!valid} className="btn-soft rounded-xl px-6 py-3 font-semibold"
          onClick={() => valid && router.push(`/sala/${valid}`)}>Entrar</button>
      </div>
    </section>
  );
}
