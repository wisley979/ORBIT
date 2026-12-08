// REGISTRO DO SERVICE WORKER
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .then(() => {
        console.log("Orbit preparado para funcionar offline.");
      })
      .catch(error => {
        console.error("Erro ao preparar o modo offline:", error);
      });
  });
}

// INSTALAÇÃO DO APLICATIVO
let eventoInstalacao;
const installButton = document.getElementById("installButton");

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();

  eventoInstalacao = event;
  installButton.hidden = false;
});

installButton.addEventListener("click", async () => {
  if (!eventoInstalacao) return;

  eventoInstalacao.prompt();

  await eventoInstalacao.userChoice;

  eventoInstalacao = null;
  installButton.hidden = true;
});

// QUANDO O APLICATIVO FOR INSTALADO
window.addEventListener("appinstalled", () => {
  installButton.hidden = true;
  console.log("Orbit instalado com sucesso!");
});