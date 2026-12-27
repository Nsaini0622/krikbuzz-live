import { useState } from "react";

import {
  Play,
  LoaderCircle,
} from "lucide-react";

import toast from "react-hot-toast";

import Navbar from "../components/layout/Navbar";

import {
  protectedApi,
} from "../services/protected-api";

import {
  getErrorMessage,
} from "../utils/error";

export default function AdminPage() {
  const [loading, setLoading] =
    useState(false);

  const [lastSeq, setLastSeq] =
    useState<number | null>(null);

  async function handleSimulate() {
    setLoading(true);

    try {
      const { data } = await protectedApi.post(
        "/matches/demo/simulate"
      );

      setLastSeq(data.ball.seq);

      toast.success(
        `Delivery #${data.ball.seq} generated`
      );
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#090e14]
      text-slate-100"
    >
      <Navbar />

      <main className="mx-auto max-w-3xl
        px-4 py-8"
      >
        <h1 className="text-3xl font-bold">
          Admin Dashboard
        </h1>

        <p className="mt-2 text-slate-400">
          Manage the live demo simulator.
        </p>

        <section className="mt-6 rounded-2xl
          border border-slate-800
          bg-slate-900 p-6"
        >
          <h2 className="text-lg font-semibold">
            Demo Match Simulator
          </h2>

          <p className="mt-2 text-sm
            text-slate-400"
          >
            The automatic simulator generates a
            delivery approximately every 2.5 seconds.
            You can also manually trigger a delivery.
          </p>

          <button
            disabled={loading}
            onClick={handleSimulate}
            className="mt-5 flex items-center
            gap-2 rounded-xl bg-emerald-600
            px-5 py-3 font-semibold
            hover:bg-emerald-500
            disabled:opacity-50"
          >
            {loading ? (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            ) : (
              <Play size={18} />
            )}

            {loading
              ? "Generating..."
              : "Generate Next Ball"}
          </button>

          {lastSeq !== null && (
            <p className="mt-4 text-sm
              text-emerald-400"
            >
              Last manually generated delivery:
              {" #"}{lastSeq}
            </p>
          )}
        </section>
      </main>
    </div>
  );
}