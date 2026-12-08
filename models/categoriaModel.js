const Database = require("../database/database");

class CategoriaModel {
  #COD_CAT;
  #NOME_CAT;

  get COD_CAT() {
    return this.#COD_CAT;
  }
  set COD_CAT(v) {
    this.#COD_CAT = v;
  }

  get NOME_CAT() {
    return this.#NOME_CAT;
  }
  set NOME_CAT(v) {
    this.#NOME_CAT = v;
  }

  constructor(cod, nome) {
    this.#COD_CAT = cod;
    this.#NOME_CAT = nome;
  }

  async cadastrarCategoria() {
    let sql = "INSERT INTO CATEGORIA (COD_CAT, NOME_CAT) VALUES (?, ?)";
    let values = [this.#COD_CAT, this.#NOME_CAT];
    let db = new Database();
    let result = await db.ExecutaComandoNonQuery(sql, values);

    return result;
  }

  async listarCategoria(ordenarPorNome = false) {
    let sql = ordenarPorNome
      ? "SELECT COD_CAT, NOME_CAT FROM CATEGORIA ORDER BY NOME_CAT"
      : "SELECT * FROM CATEGORIA";
    let db = new Database();
    let rows = await db.ExecutaComando(sql);
    let lista = [];

    for (let i = 0; i < rows.length; i++) {
      lista.push(rows[i]);
    }

    return lista;
  }

  async atualizarCategoria() {
    let sql = "UPDATE CATEGORIA SET NOME_CAT = ? WHERE COD_CAT = ?";
    let db = new Database();
    let values = [this.#NOME_CAT, this.#COD_CAT];
    let result = await db.ExecutaComandoNonQuery(sql, values);

    return result;
  }

  async excluirCategoria(id) {
    let sql = "DELETE FROM CATEGORIA WHERE COD_CAT = ?";
    let value = [id];
    let db = new Database();
    let result = await db.ExecutaComandoNonQuery(sql, value);

    return result;
  }

  async obterCategoriaId(id) {
    let sql = "SELECT * FROM CATEGORIA WHERE COD_CAT = ?"
    let value = [id];
    
    let db = new Database();
    let rows = await db.ExecutaComando(sql, value);

    if (rows.length > 0) {
        let row = rows[0];

        let categoria = new CategoriaModel(row["COD_CAT"], row["NOME_CAT"]);

        return categoria;
    }

    return null;
  }
}

module.exports = CategoriaModel;
