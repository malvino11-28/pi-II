const Database = require("../database/database");

class ProdutoModel {
  #COD_PROD;
  #COD_MAR; // marca fk
  #COD_CAT; // categoria fk
  #NOME_PROD;
  #DESC_RED_PROD; // descricao reduzida
  #DESC_PROD;
  #UNI_MEDIDA_PROD;
  #VALOR_UNI_PROD;
  #IMAGEM_PROD;
  #QTD_PROD;

  get COD_PROD() {
    return this.#COD_PROD;
  }
  set COD_PROD(v) {
    this.#COD_PROD = v;
  }

  get COD_MAR() {
    return this.#COD_MAR;
  }
  set COD_MAR(v) {
    this.#COD_MAR = v;
  }

  get COD_CAT() {
    return this.#COD_CAT;
  }
  set COD_CAT(v) {
    this.#COD_CAT = v;
  }

  get NOME_PROD() {
    return this.#NOME_PROD;
  }
  set NOME_PROD(v) {
    this.#NOME_PROD = v;
  }

  get DESC_RED_PROD() {
    return this.#DESC_RED_PROD;
  }
  set DESC_RED_PROD(v) {
    this.#DESC_RED_PROD = v;
  }

  get DESC_PROD() {
    return this.#DESC_PROD;
  }
  set DESC_PROD(v) {
    this.#DESC_PROD = v;
  }

  get UNI_MEDIDA_PROD() {
    return this.#UNI_MEDIDA_PROD;
  }
  set UNI_MEDIDA_PROD(v) {
    this.#UNI_MEDIDA_PROD = v;
  }

  get VALOR_UNI_PROD() {
    return this.#VALOR_UNI_PROD;
  }
  set VALOR_UNI_PROD(v) {
    this.#VALOR_UNI_PROD = v;
  }

  get IMAGEM_PROD() { 
    return this.#IMAGEM_PROD;
  }
  set IMAGEM_PROD(v) {
    this.#IMAGEM_PROD = v;
  }

  get QTD_PROD() {
    return this.#QTD_PROD;
  }

  set QTD_PROD(v) {
    this.#QTD_PROD = v;
  }

  constructor(cod_prod, cod_mar, cod_cat, nome, desc, desc_red, uni, valor, img, qtd = 0) {
      this.#COD_PROD = cod_prod;
      this.#COD_MAR = cod_mar;
      this.#COD_CAT = cod_cat;
      this.#NOME_PROD = nome;
      this.#DESC_PROD = desc;
      this.#DESC_RED_PROD = desc_red;
      this.#UNI_MEDIDA_PROD = uni;
      this.#VALOR_UNI_PROD = valor;
      this.#IMAGEM_PROD = img;
      this.#QTD_PROD = qtd;
  }

  async cadastrarProduto() {
      let sql = `INSERT INTO PRODUTO
          (COD_MAR, COD_CAT, NOME_PROD, DESC_PROD,
          DESC_RED_PROD, UNI_MEDIDA_PROD, VALOR_UNI_PROD,
          IMAGEM_PROD, QTD_PROD)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

      let values = [
          this.#COD_MAR,
          this.#COD_CAT,
          this.#NOME_PROD,
          this.#DESC_PROD,
          this.#DESC_RED_PROD,
          this.#UNI_MEDIDA_PROD,
          this.#VALOR_UNI_PROD,
          this.#IMAGEM_PROD,
          0
      ];

      let db = new Database();

      let result = await db.ExecutaComandoLastInserted(sql, values);

      return result;
  }

  async listarProdutos(filtros = null, formato = null) {
    let db = new Database();

    if (formato === "identificacao") {
      return await db.ExecutaComando(`
          SELECT COD_PROD, NOME_PROD
          FROM PRODUTO
          ORDER BY NOME_PROD
      `);
    }

    if (filtros) {
      let sql = `
          SELECT P.COD_PROD, P.NOME_PROD, P.UNI_MEDIDA_PROD,
              P.VALOR_UNI_PROD, M.NOME_MAR, C.NOME_CAT,
              P.QTD_PROD AS ESTOQUE_TOTAL,
              COALESCE(E.ESTOQUE_DISPONIVEL, 0)
                  AS ESTOQUE_DISPONIVEL,
              DATE_FORMAT(E.MENOR_VALIDADE, '%d/%m/%Y')
                  AS VALIDADE,
              COALESCE(Q.QTD_PEDIDA, 0) AS QTD_PEDIDA
          FROM PRODUTO P
          LEFT JOIN MARCA M ON M.COD_MAR = P.COD_MAR
          LEFT JOIN CATEGORIA C ON C.COD_CAT = P.COD_CAT

          LEFT JOIN (
              SELECT COD_PROD,
                  SUM(
                      CASE
                          WHEN DATA_VENC_LOTE >= CURDATE()
                          THEN EST_LOTE
                          ELSE 0
                      END
                  ) AS ESTOQUE_DISPONIVEL,
                  MIN(
                      CASE
                          WHEN EST_LOTE > 0
                          THEN DATA_VENC_LOTE
                      END
                  ) AS MENOR_VALIDADE
              FROM LOTE
              GROUP BY COD_PROD
          ) E ON E.COD_PROD = P.COD_PROD

          LEFT JOIN (
              SELECT I.COD_PROD, SUM(I.QTD_PROD) AS QTD_PEDIDA
              FROM ITEM_PEDIDO I
              INNER JOIN PEDIDO PE ON PE.COD_PED = I.COD_PED
              WHERE PE.STATUS_PED <> 'Cancelado'
              GROUP BY I.COD_PROD
          ) Q ON Q.COD_PROD = P.COD_PROD

          WHERE 1 = 1
      `;

      let valores = [];

      if (filtros.marca) {
          sql += " AND P.COD_MAR = ?";
          valores.push(filtros.marca);
      }

      if (filtros.categoria) {
          sql += " AND P.COD_CAT = ?";
          valores.push(filtros.categoria);
      }

      if (filtros.estoqueMin) {
          sql += " AND COALESCE(E.ESTOQUE_DISPONIVEL, 0) >= ?";
          valores.push(filtros.estoqueMin);
      }

      if (filtros.estoqueMax) {
          sql += " AND COALESCE(E.ESTOQUE_DISPONIVEL, 0) <= ?";
          valores.push(filtros.estoqueMax);
      }

      if (filtros.validade) {
          sql += `
              AND EXISTS (
                  SELECT 1
                  FROM LOTE LV
                  WHERE LV.COD_PROD = P.COD_PROD
                      AND LV.EST_LOTE > 0
                      AND LV.DATA_VENC_LOTE <= ?
              )
          `;

          valores.push(filtros.validade);
      }

      if (filtros.fornecedor) {
          sql += `
              AND EXISTS (
                  SELECT 1
                  FROM ITEM_COMPRA IC
                  INNER JOIN COMPRA CO
                      ON CO.COD_COMPRA = IC.COD_COMPRA
                  WHERE IC.COD_PROD = P.COD_PROD
                      AND CO.COD_PESSOA = ?
              )
          `;

          valores.push(filtros.fornecedor);
      }

      if (filtros.ordem == "mais") {
          sql += `
              ORDER BY QTD_PEDIDA DESC, P.NOME_PROD, P.COD_PROD
          `;
      } else if (filtros.ordem == "menos") {
          sql += `
              ORDER BY QTD_PEDIDA ASC, P.NOME_PROD, P.COD_PROD
          `;
      } else {
          sql += " ORDER BY P.NOME_PROD, P.COD_PROD";
      }

      return await db.ExecutaComando(sql, valores);
    }

    let sql = "SELECT * FROM PRODUTO"
    let linhas = await db.ExecutaComando(sql);
    let lista = [];

    for (let i = 0;i<linhas.length;i++) {
      let linha = linhas[i];

      // convertendo binário para base64
      let imagemBase64 = "";
      if (linha["IMAGEM_PROD"] != null) {
        imagemBase64 = "data:image/png;base64," + linha["IMAGEM_PROD"].toString("base64");
      }
      let produto = new ProdutoModel(
        linha["COD_PROD"],
        linha["COD_MAR"],
        linha["COD_CAT"],
        linha["NOME_PROD"],
        linha["DESC_PROD"],
        linha["DESC_RED_PROD"],
        linha["UNI_MEDIDA_PROD"],
        linha["VALOR_UNI_PROD"],
        imagemBase64,
        linha["QTD_PROD"]
    );      
      lista.push(produto);
    }

    return lista;
  }

  async atualizarProduto() {
    let sql = "UPDATE PRODUTO SET COD_MAR = ?, COD_CAT = ?, NOME_PROD = ?, DESC_PROD = ?, DESC_RED_PROD = ?, UNI_MEDIDA_PROD = ?, VALOR_UNI_PROD = ?";
    let values = [this.#COD_MAR, this.#COD_CAT, this.#NOME_PROD, this.#DESC_PROD, this.#DESC_RED_PROD, this.#UNI_MEDIDA_PROD, this.#VALOR_UNI_PROD];
    let db = new Database();

    if (this.#IMAGEM_PROD != null) {
      sql += ", IMAGEM_PROD = ?";
      values.push(this.#IMAGEM_PROD);
    }

    sql += " WHERE COD_PROD = ?";
    values.push(this.#COD_PROD);

    let result = await db.ExecutaComandoNonQuery(sql, values);

    return result;
  }
  
  async excluirProduto(id) {
      let sql = `
          DELETE FROM PRODUTO
          WHERE COD_PROD = ?
              AND NOT EXISTS (
                  SELECT 1 FROM LOTE
                  WHERE LOTE.COD_PROD = PRODUTO.COD_PROD
              )
              AND NOT EXISTS (
                  SELECT 1 FROM ITEM_PEDIDO
                  WHERE ITEM_PEDIDO.COD_PROD = PRODUTO.COD_PROD
              )
              AND NOT EXISTS (
                  SELECT 1 FROM ITEM_COMPRA
                  WHERE ITEM_COMPRA.COD_PROD = PRODUTO.COD_PROD
              )
              AND NOT EXISTS (
                  SELECT 1 FROM ITEM_PROMO
                  WHERE ITEM_PROMO.COD_PROD = PRODUTO.COD_PROD
              )
              AND NOT EXISTS (
                  SELECT 1 FROM ITEM_ENTREGA
                  WHERE ITEM_ENTREGA.COD_PROD = PRODUTO.COD_PROD
              )
              AND NOT EXISTS (
                  SELECT 1 FROM ITEM_DESC
                  WHERE ITEM_DESC.COD_PROD = PRODUTO.COD_PROD
              )
      `;

      let value = [id];
      let db = new Database();

      let result = await db.ExecutaComandoNonQuery(sql, value);

      return result;
  }

  async obterProdutoId(id) {
  let sql = "SELECT * FROM PRODUTO WHERE COD_PROD = ?"
  let value = [id];
  
  let db = new Database();
  let linhas = await db.ExecutaComando(sql, value);

  if (linhas.length > 0) {
      let linha = linhas[0];

      // convertendo binário para base64
      let imagemBase64 = "";
      if (linha["IMAGEM_PROD"] != null) {
        imagemBase64 = "data:image/png;base64," + linha["IMAGEM_PROD"].toString("base64");
      }

      let produto = new ProdutoModel(
        linha["COD_PROD"],
        linha["COD_MAR"],
        linha["COD_CAT"],
        linha["NOME_PROD"],
        linha["DESC_PROD"],
        linha["DESC_RED_PROD"],
        linha["UNI_MEDIDA_PROD"],
        linha["VALOR_UNI_PROD"],
        imagemBase64,
        linha["QTD_PROD"]
      );
      if (linha['IMAGEM_PROD'] != null) {
        produto.imagemBase64 = global.CAMINHO_IMG_BROWSER + linha["IMAGEM_PROD"];
        produto.possuiImagem = true;
      } else {
        produto.imagemBase64 = global.CAMINHO_IMG_BROWSER + "sem-foto.png";
        produto.possuiImagem = false;
      }

      return produto;
  }

  return null;
  }
}

module.exports = ProdutoModel;

// COD_PROD INT PRIMARY KEY AUTO_INCREMENT,
// COD_MAR INT NOT NULL,
// COD_CAT INT NOT NULL,

// NOME_PROD VARCHAR(100) NOT NULL,
// DESC_RED_PROD VARCHAR(255) NOT NULL,
// DESC_PROD TEXT NOT NULL,

// UNI_MEDIDA_PROD ENUM('KG', 'G', 'UN', 'L', 'ML') NOT NULL,
// VALOR_UNI_PROD NUMERIC(6, 2) NOT NULL,

// CONSTRAINT fk_prod_mar
//     FOREIGN KEY (COD_MAR)
//     REFERENCES MARCA (COD_MAR),

// CONSTRAINT fk_prod_cat
//     FOREIGN KEY (COD_CAT)
//     REFERENCES CATEGORIA (COD_CAT),
