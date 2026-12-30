// Apresentação da conexão sem acessar ou exibir credenciais.
export function connectionPresentation(profile, permitted, diagnostic) {
  const configured = Boolean(profile?.apiKey && profile?.model && permitted);
  const current = configured && diagnostic?.revision && diagnostic.revision === profile.revision && diagnostic.model === profile.model ? diagnostic : null;
  const failed = Boolean(current && current.code !== "OK");
  const limited = ["QUOTA", "RATE_LIMIT", "INCOMPLETE"].includes(current?.code);
  const connected = Boolean(configured && (profile.verifiedAt || current?.verified || current?.code === "OK") && (!failed || limited));
  const seconds = current && Number.isFinite(current.durationMs) ? (Math.max(0, current.durationMs) / 1000).toFixed(1) : "—";
  const reason = {
    AUTH: ["Chave recusada", "Confira a chave e teste a conexão."],
    PERMISSION: ["Acesso negado", "Confira a permissão do projeto e do modelo."],
    MODEL: ["Modelo indisponível", "Consulte os modelos da conta."],
    NETWORK: ["Sem conexão", "Confira a internet e o acesso à API."],
    TIMEOUT: ["Tempo esgotado", "O provedor demorou a responder."],
    QUOTA: ["Cota esgotada", "Confira a cota e os créditos do projeto."],
    RATE_LIMIT: ["Limite temporário", current?.until > Date.now() ? "Aguarde até " + new Date(current.until).toLocaleTimeString("pt-BR") + "." : "Tente novamente quando a cota estiver disponível."],
    INCOMPLETE: ["Revisão incompleta", "O texto foi preservado. Tente um trecho menor."]
  }[current?.code];
  return {
    configured, connected,
    label: connected ? "Conectado" : "Desconectado",
    diagnosticState: current ? failed ? "error" : "success" : "",
    diagnosticTitle: reason?.[0] ?? (current ? failed ? "Falha na conexão" : "Conexão funcionando" : "Conexão e diagnóstico"),
    diagnosticText: reason?.[1] ?? (current
      ? failed
        ? "Não foi possível conectar" + (current.httpStatus ? " · HTTP " + current.httpStatus : "") + ". Tente novamente."
        : "Resposta recebida em " + seconds + " s."
      : "Teste o modelo para verificar a conexão.")
  };
}

