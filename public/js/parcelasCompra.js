function gerarParcelasCompra(saldoCentavos, quantidade, primeiroVencimento) {
    if (!Number.isSafeInteger(saldoCentavos) || !Number.isInteger(quantidade) ||
        quantidade < 1 || quantidade > saldoCentavos || typeof primeiroVencimento !== "string" ||
        !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(primeiroVencimento)) {
        return [];
    }

    let [ano, mes, dia] = primeiroVencimento.split("-").map(Number);
    let ultimoMes = mes + quantidade - 2;

    if (ano + Math.floor(ultimoMes / 12) > 9999) {
        return [];
    }

    let valorBase = Math.floor(saldoCentavos / quantidade);
    let centavosRestantes = saldoCentavos % quantidade;
    let parcelas = [];

    for (let i = 0; i < quantidade; i++) {
        let ultimoDiaDoMes = new Date(Date.UTC(ano, mes + i, 0));
        let diaVencimento = Math.min(dia, ultimoDiaDoMes.getUTCDate());
        let vencimento = ultimoDiaDoMes.toISOString().slice(0, 8) + String(diaVencimento).padStart(2, "0");
        let centavos = valorBase;

        if (i >= quantidade - centavosRestantes) {
            centavos++;
        }

        parcelas.push({ centavos, vencimento });
    }

    return parcelas;
}

if (typeof module !== "undefined") {
    module.exports = gerarParcelasCompra;
}
