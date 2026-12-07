// ======================================
// BANCO DE DADOS INDEXEDDB
// ======================================

let db;

const abrirBanco = indexedDB.open("UniversoAcademico", 1);

abrirBanco.onupgradeneeded = function (event) {
    db = event.target.result;

    if (!db.objectStoreNames.contains("materiais")) {
        db.createObjectStore("materiais", {
            keyPath: "id",
            autoIncrement: true
        });
    }
};

abrirBanco.onsuccess = function (event) {
    db = event.target.result;
    carregarMateriais();
};

abrirBanco.onerror = function () {
    alert("Não foi possível abrir o banco de dados.");
};


// ======================================
// ELEMENTOS
// ======================================

const materialsList = document.getElementById("materialsList");
const pesquisa = document.getElementById("pesquisa");
const emptyMessage = document.getElementById("emptyMessage");
const materialForm = document.getElementById("materialForm");
const subjectCards = document.querySelectorAll(".subject-card");

let materiais = [];
let filtroAtual = "";


// ======================================
// MATERIAIS INICIAIS
// ======================================

const materiaisIniciais = [
    {
        nome: "Resumo: Sistema Nervoso",
        disciplina: "Biologia",
        tipo: "PDF",
        link: "#",
        arquivo: null
    },
    {
        nome: "Lista de Exercícios - Física",
        disciplina: "Física",
        tipo: "Exercício",
        link: "#",
        arquivo: null
    },
    {
        nome: "Apresentação: Ecologia",
        disciplina: "Biologia",
        tipo: "Apresentação",
        link: "#",
        arquivo: null
    }
];


// ======================================
// CARREGAR MATERIAIS
// ======================================

function carregarMateriais() {

    const transacao = db.transaction("materiais", "readonly");
    const armazenamento = transacao.objectStore("materiais");

    const requisicao = armazenamento.getAll();

    requisicao.onsuccess = function () {

        materiais = [...materiaisIniciais, ...requisicao.result];

        mostrarMateriais();

    };
}


// ======================================
// SALVAR MATERIAL
// ======================================

function salvarMaterial(material) {

    return new Promise((resolve, reject) => {

        if (!db) {
            reject(new Error("Banco de dados não está disponível."));
            return;
        }

        const transacao = db.transaction("materiais", "readwrite");
        const armazenamento = transacao.objectStore("materiais");

        armazenamento.add(material);

        transacao.oncomplete = function () {
            resolve();
        };

        transacao.onerror = function () {
            reject(transacao.error);
        };

        transacao.onabort = function () {
            reject(transacao.error);
        };

    });

}


// ======================================
// MOSTRAR MATERIAIS
// ======================================

function mostrarMateriais(lista = materiais) {

    materialsList.innerHTML = "";

    if (lista.length === 0) {

        emptyMessage.style.display = "block";
        return;

    }

    emptyMessage.style.display = "none";

    lista.forEach(material => {

        const linha = document.createElement("div");
        linha.classList.add("material-row");

        const informacoes = document.createElement("div");
        informacoes.classList.add("material-info");

        const icone = document.createElement("div");
        icone.classList.add("file-icon");
        icone.textContent = material.tipo === "PDF" ? "PDF" : "DOC";

        const detalhes = document.createElement("div");

        const titulo = document.createElement("h3");
        titulo.textContent = material.nome;

        const descricao = document.createElement("p");
        descricao.textContent = `${material.disciplina} • ${material.tipo}`;

        detalhes.append(titulo, descricao);
        informacoes.append(icone, detalhes);

        const acoes = document.createElement("div");

        const abrir = document.createElement("button");
        abrir.textContent = "↗";
        abrir.title = "Abrir material";

        abrir.addEventListener("click", function () {

            if (material.arquivo) {

                const endereco = URL.createObjectURL(material.arquivo);
                window.open(endereco, "_blank");

            } else if (material.link && material.link !== "#") {

                window.open(material.link, "_blank");

            } else {

                alert("Este material é apenas um exemplo.");

            }

        });

        acoes.appendChild(abrir);

        if (material.id !== undefined) {

            const excluir = document.createElement("button");
            excluir.textContent = "🗑";
            excluir.title = "Excluir material";

            excluir.addEventListener("click", function () {
                excluirMaterial(material.id);
            });

            acoes.appendChild(excluir);

        }

        linha.append(informacoes, acoes);

        materialsList.appendChild(linha);

    });

}


// ======================================
// EXCLUIR MATERIAL
// ======================================

function excluirMaterial(id) {

    if (!confirm("Deseja excluir este material?")) {
        return;
    }

    const transacao = db.transaction("materiais", "readwrite");

    transacao.objectStore("materiais").delete(id);

    transacao.oncomplete = function () {
        carregarMateriais();
    };

}


// ======================================
// PESQUISA
// ======================================

pesquisa.addEventListener("input", function () {

    const texto = this.value.toLowerCase();

    const resultado = materiais.filter(material => {

        return material.nome.toLowerCase().includes(texto) ||
            material.disciplina.toLowerCase().includes(texto);

    });

    mostrarMateriais(resultado);

});


// ======================================
// FILTRAR DISCIPLINAS
// ======================================

subjectCards.forEach(card => {

    card.addEventListener("click", function () {

        const disciplina = this.dataset.subject;

        if (filtroAtual === disciplina) {

            filtroAtual = "";

            subjectCards.forEach(c => c.classList.remove("selected"));

            mostrarMateriais();
            return;

        }

        filtroAtual = disciplina;

        subjectCards.forEach(c => c.classList.remove("selected"));

        this.classList.add("selected");

        const resultado = materiais.filter(material =>
            material.disciplina === disciplina
        );

        mostrarMateriais(resultado);

    });

});


// ======================================
// CADASTRAR MATERIAL
// ======================================

materialForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const nome = document.getElementById("materialName").value.trim();

    const disciplina = document.getElementById("materialSubject").value;

    const tipo = document.getElementById("materialType").value;

    const link = document.getElementById("materialLink").value.trim();

    const arquivo = document.getElementById("materialFile").files[0];

    if (!arquivo && !link) {
        alert("Selecione um arquivo ou informe um link.");
        return;
    }

    if (arquivo && arquivo.size > 20 * 1024 * 1024) {
        alert("O arquivo deve ter no máximo 20 MB.");
        return;
    }

    const novoMaterial = {

        nome,
        disciplina,
        tipo,
        link,
        arquivo: arquivo || null,
        nomeArquivo: arquivo ? arquivo.name : null

    };

    try {

        await salvarMaterial(novoMaterial);

        filtroAtual = "";

        pesquisa.value = "";

        subjectCards.forEach(c => c.classList.remove("selected"));

        materialForm.reset();

        carregarMateriais();

        alert("Material cadastrado com sucesso!");

    } catch (erro) {

        alert("Não foi possível salvar o material.");

    }

});


// ======================================
// BOTÃO VER TODOS
// ======================================

document.getElementById("showAll").addEventListener("click", function () {

    filtroAtual = "";

    pesquisa.value = "";

    subjectCards.forEach(c => c.classList.remove("selected"));

    mostrarMateriais();

});


// ======================================
// TEMA CLARO E ESCURO
// ======================================

const themeButton = document.getElementById("themeButton");

themeButton.addEventListener("click", function () {

    document.body.classList.toggle("light");

    themeButton.textContent =
        document.body.classList.contains("light") ? "☾" : "☀";

});


// ======================================
// MENU ATIVO
// ======================================

const menuItems = document.querySelectorAll(".menu-item");

menuItems.forEach(item => {

    item.addEventListener("click", function () {

        menuItems.forEach(menu => menu.classList.remove("active"));

        this.classList.add("active");

    });

});
