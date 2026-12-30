import { useState } from "react";
import { FiCheck } from "react-icons/fi";
import { api } from "@/services/api";

export default function FeedbackForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const canSubmit = name.trim().length > 0 && message.trim().length > 0 && status !== "sending";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setStatus("sending");
    setErrorMsg("");

    try {
      await api.sendFeedback({
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
      });
      setStatus("sent");
      setName("");
      setEmail("");
      setMessage("");
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Erro ao enviar. Tente novamente.");
    }
  };

  if (status === "sent") {
    return (
      <div role="status">
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <FiCheck aria-hidden="true" className="text-accent" />
          Mensagem enviada!
        </h3>
        <p className="mt-1.5 mb-4 text-muted">Obrigado pelo seu feedback. Ele será lido com atenção.</p>
        <button type="button" onClick={() => setStatus("idle")} className="btn">Enviar outro</button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="feedback-name" className="label">Nome</label>
          <input
            id="feedback-name"
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 100))}
            placeholder="Seu nome"
            maxLength={100}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="feedback-email" className="label">E-mail (opcional)</label>
          <input
            id="feedback-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value.slice(0, 200))}
            placeholder="seu@email.com"
            maxLength={200}
            className="field"
          />
        </div>
      </div>

      <div>
        <label htmlFor="feedback-message" className="label">Mensagem</label>
        <textarea
          id="feedback-message"
          required
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
          placeholder="Feedback sobre um artigo, sugestão de tema, dúvida..."
          maxLength={2000}
          rows={5}
          className="field"
        />
      </div>

      <p className="text-[0.8125rem] leading-relaxed text-muted">
        Seu nome, e-mail e mensagem ficam guardados para que eu possa ler e responder. Eles não aparecem no site.
      </p>

      {status === "error" && <p role="alert" className="text-sm text-danger">{errorMsg}</p>}

      <div className="flex items-center justify-between gap-4">
        <button type="submit" disabled={!canSubmit} className="btn btn-primary">
          {status === "sending" ? "Enviando..." : "Enviar mensagem"}
        </button>
        <span className="text-[0.8125rem] text-muted tabular-nums">{message.length}/2000</span>
      </div>
    </form>
  );
}
