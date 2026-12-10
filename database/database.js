const mysql = require("mysql2");

class Database {
  #conexao;

  get conexao() {
    return this.#conexao;
  }
  set conexao(conexao) {
    this.#conexao = conexao;
  }

  constructor(conexao = null) {
    this.#conexao = conexao || mysql.createPool({
      host: "132.226.245.178",
      database: "PFS1_10442522717",
      user: "10442522717",
      password: "10442522717",
      idleTimeout: 30000,
      connectionLimit: 50,
    });
  }

  async transacao(operacao) {
    let conexao = await new Promise((resolve, reject) => {
      this.#conexao.getConnection((erro, conexao) => {
        if (erro) reject(erro);
        else resolve(conexao);
      });
    });
    let transacao = conexao.promise();

    try {
      await transacao.beginTransaction();
      let resultado = await operacao(new Database(conexao));

      if (resultado === false) {
        await transacao.rollback();
      } else {
        await transacao.commit();
      }

      return resultado;
    } catch (erro) {
      await transacao.rollback();
      throw erro;
    } finally {
      conexao.release();
    }
  }

  ExecutaComando(sql, valores) {
    var cnn = this.#conexao;
    return new Promise(function (res, rej) {
      cnn.query(sql, valores, function (error, results, fields) {
        if (error) rej(error);
        else res(results);
      });
    });
  }

  ExecutaComandoNonQuery(sql, valores) {
    var cnn = this.#conexao;
    return new Promise(function (res, rej) {
      cnn.query(sql, valores, function (error, results, fields) {
        if (error) rej(error);
        else res(results.affectedRows > 0);
      });
    });
  }

  ExecutaComandoLastInserted(sql, valores) {
    var cnn = this.#conexao;
    return new Promise(function (res, rej) {
      cnn.query(sql, valores, function (error, results, fields) {
        if (error) rej(error);
        else res(results.insertId);
      });
    });
  }
}

module.exports = Database;
