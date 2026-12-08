document.addEventListener("DOMContentLoaded", () => {
    let botao = document.querySelector("#btnDescartar");
    let botaoTudo = document.querySelector("#btnDescartarTudo");

    if (botao) {
        botao.addEventListener("click", registrarDescarte);
    }

    if (botaoTudo) {
        botaoTudo.addEventListener("click", registrarDescarte);
    }

    function registrarDescarte() {
        let id = this.dataset.id;

        let campoQtd = document.querySelector("#quantidadeDescarte");
        let campoMotivo = document.querySelector("#motivoDescarte");

        let tudo = this.id === "btnDescartarTudo";

        if (tudo) {
            campoQtd.value = campoQtd.max;
        }

        let qtd = Number(campoQtd.value);
        let motivo = campoMotivo.value.trim();

        if (
            !Number.isFinite(qtd) ||
            qtd <= 0 ||
            qtd > Number(campoQtd.max) ||
            Number(qtd.toFixed(2)) !== qtd ||
            (campoQtd.step === "1" && !Number.isInteger(qtd)) ||
            motivo === ""
        ) {
            alert("Informe uma quantidade válida e um motivo de descarte!");
            return;
        }

        let mensagem = tudo ? `Confirma o descarte de todo o estoque deste lote (${qtd})?` : `Confirma o descarte de ${qtd} deste lote?`;

        if (!confirm(mensagem)) {
            return;
        }

        botao.disabled = true;
        botaoTudo.disabled = true;

        let obj = {
            qtd: qtd,
            motivo: motivo,
            tudo: tudo
        };

        fetch(`/admin/produto/descarte-lote/${id}`, {
            method: "POST",
            headers: {
                "Content-type": "application/json"
            },
            body: JSON.stringify(obj)
        }).then(res => {
            return res.json();
        }).then(resBody => {
            alert(resBody.msg);

            if (resBody.ok) {
                window.location.reload();
            } else {
                botao.disabled = false;
                botaoTudo.disabled = false;
            }
        });
    }
});