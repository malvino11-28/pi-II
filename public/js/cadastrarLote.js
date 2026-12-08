document.addEventListener("DOMContentLoaded", () => {
    let btnCadastrar = document.querySelector("#btnSalvar");
    let btnExcluir = document.querySelectorAll(".btn-excluir");
    let btnAlterar = document.querySelector("#btnSalvarAlteracao");

    let form = document.querySelector("#formLote");
    let produto = document.querySelector("#produtoLote");
    let numeroLote = document.querySelector("#numLote");
    let dataFabricacao = document.querySelector("#dataFabLote");
    let dataVencimento = document.querySelector("#dataVencLote");
    let estoque = document.querySelector("#estLote");

    let campos = [
        numeroLote,
        dataFabricacao,
        dataVencimento,
        estoque
    ];

    for (let i = 0; i < btnExcluir.length; i++) {
        btnExcluir[i].addEventListener("click", excluirLote);
    }

    if (btnCadastrar) {
        btnCadastrar.addEventListener("click", cadastrarLote);
    }

    if (btnAlterar) {
        btnAlterar.addEventListener("click", alterarLote);
    }

    for (let i = 0; i < campos.length; i++) {
        campos[i].addEventListener("blur", () => {
            validarCampos(campos[i]);
        });

        campos[i].addEventListener("change", () => {
            validarCampos(campos[i]);

            if (
                campos[i] === dataFabricacao &&
                dataVencimento.value !== ""
            ) {
                validarCampos(dataVencimento);
            }
        });
    }

    form.addEventListener("reset", () => {
        for (let i = 0; i < campos.length; i++) {
            campos[i].classList.remove("is-valid");
            campos[i].classList.remove("is-invalid");
            campos[i].setCustomValidity("");
        }
    });

    function validarCampos(campo = null) {
        numeroLote.setCustomValidity("");
        dataVencimento.setCustomValidity("");

        if (numeroLote.value.trim() === "") {
            numeroLote.setCustomValidity("Informe o número do lote.");
        }

        if (
            dataVencimento.value !== "" &&
            dataFabricacao.value !== "" &&
            dataVencimento.value <= dataFabricacao.value
        ) {
            dataVencimento.setCustomValidity(
                "A validade deve ser posterior à fabricação."
            );
        }

        let valido = true;

        for (let i = 0; i < campos.length; i++) {
            let campoValido = campos[i].checkValidity();

            if (campo === null || campo === campos[i]) {
                if (campoValido) {
                    campos[i].classList.remove("is-invalid");
                    campos[i].classList.add("is-valid");
                } else {
                    campos[i].classList.remove("is-valid");
                    campos[i].classList.add("is-invalid");
                }
            }

            if (!campoValido) {
                valido = false;
            }
        }

        return valido;
    }

    function cadastrarLote() {
        let idAlteracao = document.querySelector("#idLote");
        let alteracao = idAlteracao !== null;

        if (
            !validarCampos() ||
            produto.value <= 0 ||
            (alteracao && idAlteracao.value <= 0)
        ) {
            alert("Revise os campos em vermelho antes de salvar.");
            return;
        }

        let obj = {
            produto: produto.value,
            numeroLote: numeroLote.value.trim(),
            dataFabricacao: dataFabricacao.value,
            dataVencimento: dataVencimento.value,
            estoque: estoque.value
        };

        if (alteracao) {
            obj.id = idAlteracao.value;
        }

        fetch("/admin/produto/cadastrar-lote", {
            body: JSON.stringify(obj),
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            }
        }).then(res => {
            return res.json();
        }).then(resBody => {
            if (resBody.ok) {
                alert(
                    alteracao
                        ? "Lote atualizado com sucesso!"
                        : "Lote cadastrado com sucesso!"
                );

                if (alteracao) {
                    window.location.href =
                        "/admin/produto/gerenciamento-lote/" +
                        produto.value;
                } else {
                    window.location.reload();
                }
            } else {
                alert(resBody.msg || "Não foi possível salvar o lote.");
            }
        });
    }

    function excluirLote() {
        let idExclusao = this.dataset.id;

        if (confirm("Deseja realmente excluir este lote?")) {
            let obj = {
                id: idExclusao
            };

            fetch("/admin/produto/excluir-lote", {
                method: "POST",
                body: JSON.stringify(obj),
                headers: {
                    "Content-Type": "application/json"
                }
            }).then(res => {
                return res.json();
            }).then(resBody => {
                if (resBody.ok) {
                    alert("Lote excluído com sucesso!");
                    window.location.reload();
                } else {
                    alert("Erro ao excluir lote.");
                }
            });
        }
    }

    function alterarLote() {
        cadastrarLote();
    }
});