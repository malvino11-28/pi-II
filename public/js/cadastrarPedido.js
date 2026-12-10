const formPedido = document.getElementById("formPedido");
const camposPedido = document.getElementById("camposPedido");
const cliente = document.getElementById("cliente");
const formaRec = document.getElementById("formaRec");
const modalidade = document.getElementById("modalidade");
const endereco = document.getElementById("endereco");
const produto = document.getElementById("produto");
const quantidade = document.getElementById("quantidade");
const tabelaItens = document.getElementById("tabelaItens");
const mensagemPedido = document.getElementById("mensagemPedido");
const moedaPedido = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const numeroPedido = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

let itensPedido = [];
let totalConferido = 0;
let consultaEndereco = 0;

function mostrarMensagem(texto, classe = "text-danger") {
    mensagemPedido.className = "mt-3 mb-2 " + classe;
    mensagemPedido.textContent = texto;
}

function consultarPedido(url, dados) {
    let opcoes = { headers: { Accept: "application/json" } };

    if (dados) {
        opcoes.method = "POST";
        opcoes.headers["Content-Type"] = "application/json";
        opcoes.body = JSON.stringify(dados);
    }

    return fetch(url, opcoes).then(
        resposta => resposta.json().then(resultado => resultado, () => null),
        () => null
    );
}

async function atualizarEnderecos() {
    let consulta = ++consultaEndereco;
    let entrega = modalidade.value === "Entrega";
    document.getElementById("campoEndereco").hidden = !entrega;
    endereco.required = entrega;
    endereco.disabled = true;
    endereco.replaceChildren(new Option("Selecione um cliente primeiro", ""));

    if (!entrega || !cliente.value) {
        return;
    }

    endereco.options[0].textContent = "Consultando endereços...";
    let resultado = await consultarPedido("/admin/pedidos/cadastrar/enderecos/" + cliente.value);

    if (consulta !== consultaEndereco) {
        return;
    }

    if (!resultado || !resultado.ok) {
        endereco.options[0].textContent = "Endereços indisponíveis";
        mostrarMensagem(resultado?.msg || "Não foi possível carregar os endereços.");
        return;
    }

    if (resultado.enderecos.length === 0) {
        endereco.options[0].textContent = "Cliente sem endereço cadastrado";
        return;
    }

    endereco.options[0].textContent = "Selecione um endereço";
    for (let item of resultado.enderecos) {
        let rua = [item.RUA_END, item.NUM_END, item.COMP_END].filter(Boolean).join(", ");
        let descricao = [rua, item.BAIRRO_END, item.CIDADE_END + "/" + item.ESTADO_END].join(" - ");
        endereco.add(new Option(descricao, item.COD_END));
    }
    endereco.disabled = false;
}

function configurarQuantidade() {
    let unidade = produto.selectedOptions[0].dataset.unidade;
    quantidade.min = unidade === "UN" ? "1" : "0.01";
    quantidade.step = quantidade.min;
}

function itensParaEnvio() {
    return itensPedido.map(item => ({ id: item.produtoId, quantidade: item.quantidade }));
}

function mostrarItens() {
    tabelaItens.replaceChildren();
    let total = 0;
    let desconto = 0;

    for (let [indice, item] of itensPedido.entries()) {
        let subtotal = Math.round(item.subtotal * 100);
        let descontoItem = Math.round(item.subtotalNormal * 100) - subtotal;
        total += subtotal;
        desconto += descontoItem;

        let opcao = Array.from(produto.options).find(opcao => Number(opcao.value) === item.produtoId);
        let linha = tabelaItens.insertRow();
        linha.insertCell().textContent = item.nome;
        linha.insertCell().textContent = numeroPedido.format(item.quantidade) + " " + opcao.dataset.unidade;
        let preco = linha.insertCell();
        if (item.valorUnitario < item.valorNormal) {
            let precoNormal = document.createElement("del");
            precoNormal.className = "text-secondary me-2";
            precoNormal.textContent = moedaPedido.format(item.valorNormal);
            preco.appendChild(precoNormal);
        }
        preco.append(moedaPedido.format(item.valorUnitario));
        linha.insertCell().textContent = moedaPedido.format(descontoItem / 100);
        linha.insertCell().textContent = moedaPedido.format(item.subtotal);

        let remover = document.createElement("button");
        remover.type = "button";
        remover.className = "btn btn-sm btn-outline-danger";
        remover.textContent = "Remover";
        remover.setAttribute("aria-label", "Remover " + item.nome);
        remover.addEventListener("click", function () {
            itensPedido.splice(indice, 1);
            mostrarMensagem("");
            mostrarItens();
        });
        linha.insertCell().appendChild(remover);
    }

    if (itensPedido.length === 0) {
        let celula = tabelaItens.insertRow().insertCell();
        celula.colSpan = 6;
        celula.className = "text-center text-secondary";
        celula.textContent = "Nenhum item adicionado.";
    }

    document.getElementById("descontoPedido").textContent = moedaPedido.format(desconto / 100);
    totalConferido = total / 100;
    document.getElementById("totalPedido").textContent = moedaPedido.format(totalConferido);
}

cliente.addEventListener("change", atualizarEnderecos);
modalidade.addEventListener("change", atualizarEnderecos);
produto.addEventListener("change", configurarQuantidade);

document.getElementById("btnAdicionarItem").addEventListener("click", async function () {
    if (!produto.value || !quantidade.value) {
        mostrarMensagem("Selecione um produto e informe a quantidade.");
        return;
    }

    if (!quantidade.reportValidity()) {
        return;
    }

    let itens = itensParaEnvio();
    itens.push({ id: Number(produto.value), quantidade: quantidade.valueAsNumber });
    camposPedido.disabled = true;
    mostrarMensagem("Calculando valores...", "text-secondary");

    let resultado = await consultarPedido("/admin/pedidos/cadastrar/calcular", { itens });
    camposPedido.disabled = false;

    if (!resultado || !resultado.ok) {
        mostrarMensagem(resultado?.msg || "Não foi possível calcular os valores do pedido.");
        return;
    }

    itensPedido = resultado.itens;
    produto.value = "";
    quantidade.value = "";
    configurarQuantidade();
    mostrarMensagem("");
    mostrarItens();
});

formPedido.addEventListener("submit", async function (evento) {
    evento.preventDefault();

    if (camposPedido.disabled) {
        return;
    }

    if (produto.value || quantidade.value) {
        mostrarMensagem("Adicione o item em edição à tabela ou limpe os campos de produto e quantidade.");
        return;
    }

    if (itensPedido.length === 0) {
        mostrarMensagem("Adicione pelo menos um item ao pedido.");
        return;
    }

    if (modalidade.value === "Entrega" && !endereco.value) {
        mostrarMensagem("Selecione um endereço cadastrado para entrega.");
        return;
    }

    let dados = {
        idCliente: Number(cliente.value),
        formaRec: formaRec.value,
        modalidade: modalidade.value,
        idEndereco: modalidade.value === "Entrega" ? Number(endereco.value) : null,
        itens: itensParaEnvio(),
        totalConferido: totalConferido
    };

    camposPedido.disabled = true;
    mostrarMensagem("Registrando pedido...", "text-secondary");

    let resultado = await consultarPedido("/admin/pedidos/cadastrar", dados);

    if (!resultado) {
        mostrarMensagem("Não foi possível confirmar o resultado. Confira o gerenciamento de pedidos antes de reenviar.");
        return;
    }

    if (!resultado.ok) {
        if (resultado.calculo) {
            itensPedido = resultado.calculo.itens;
            mostrarItens();
        }
        mostrarMensagem(resultado.msg || "Não foi possível registrar o pedido.");
        camposPedido.disabled = false;
        return;
    }

    mostrarMensagem("Pedido #" + resultado.codPedido + " cadastrado com sucesso.", "text-success");
    let link = document.getElementById("pedidoCadastrado");
    link.href = "/admin/pedidos/" + resultado.codPedido;
    link.hidden = false;
});
