
const ARQUIVO_DADOS = "dados/municipios.json";

let municipios = [];

// Formatação de números
function formatarNumero(valor) {
    return Number(valor || 0).toLocaleString("pt-BR");
}

// Formatação de porcentagens
function formatarPercentual(valor) {
    return Number(valor || 0).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }) + "%";
}

// Carregar os dados dos municípios
async function carregarMunicipios() {
    try {
        const resposta = await fetch(ARQUIVO_DADOS);

        if (!resposta.ok) {
            throw new Error("Não foi possível carregar os dados.");
        }

        municipios = await resposta.json();

        calcularIndicadores();
        mostrarTabela(municipios);
        calcularIndicadores();
        mostrarTabela(municipios);
        criarGraficos();

    } catch (erro) {
        console.error("Erro:", erro);

        document.getElementById("tabela-municipios").innerHTML = `
            <tr>
                <td colspan="9">
                    Erro ao carregar os municípios.
                    Verifique o arquivo municipios.json.
                </td>
            </tr>
        `;
    }
}

// Calcular indicadores gerais
function calcularIndicadores() {

    const totalMunicipios = municipios.length;

    const totalSolicitacoes = municipios.reduce(
        (soma, municipio) =>
            soma + Number(municipio.solicitacoes || 0), 0
    );

    const totalAtendidas = municipios.reduce(
        (soma, municipio) =>
            soma + Number(municipio.solicitacoes_atendidas || 0), 0
    );

    const mediaAtendimento = totalSolicitacoes > 0
        ? (totalAtendidas / totalSolicitacoes) * 100
        : 0;

    document.getElementById("total-municipios").textContent =
        formatarNumero(totalMunicipios);

    document.getElementById("total-solicitacoes").textContent =
        formatarNumero(totalSolicitacoes);

    document.getElementById("total-atendidas").textContent =
        formatarNumero(totalAtendidas);

    document.getElementById("media-atendimento").textContent =
        formatarPercentual(mediaAtendimento);
}

// Exibir tabela de municípios
function mostrarTabela(lista) {

    const tabela = document.getElementById("tabela-municipios");

    tabela.innerHTML = "";

    if (lista.length === 0) {
        tabela.innerHTML = `
            <tr>
                <td colspan="9">Nenhum município encontrado.</td>
            </tr>
        `;
        return;
    }

    lista.forEach(municipio => {

        const linha = document.createElement("tr");

        const valores = [
            municipio.posicao,
            municipio.municipio,
            formatarNumero(municipio.documentos_habilitados),
            formatarNumero(municipio.indice_atendimento),
            formatarNumero(municipio.tempo_analise),
            formatarNumero(municipio.total),
            formatarNumero(municipio.solicitacoes),
            formatarNumero(municipio.solicitacoes_atendidas),
            formatarPercentual(municipio.indice_percentual)
        ];

        valores.forEach(valor => {
            const celula = document.createElement("td");
            celula.textContent = valor ?? "";
            linha.appendChild(celula);
        });

       // Permite clicar no município para abrir seus detalhes
linha.style.cursor = "pointer";
linha.title = "Clique para visualizar os detalhes deste município";

linha.addEventListener("click", function () {
    abrirDetalhesMunicipio(municipio);
});

tabela.appendChild(linha);
    });
}

// Pesquisa de municípios
document.getElementById("pesquisa").addEventListener(
    "input",
    function () {

        const termo = this.value
            .trim()
            .toLocaleLowerCase("pt-BR");

        const resultado = municipios.filter(municipio =>
            municipio.municipio
                .toLocaleLowerCase("pt-BR")
                .includes(termo)
        );

        mostrarTabela(resultado);
    }
);

// Iniciar painel
carregarMunicipios();
// CRIAÇÃO DOS GRÁFICOS
function criarGraficos() {

    // GRÁFICO 1: TOP 10 MUNICÍPIOS
    const top10 = [...municipios]
        .sort((a, b) =>
            Number(b.solicitacoes_atendidas) -
            Number(a.solicitacoes_atendidas)
        )
        .slice(0, 10);

    new Chart(document.getElementById("grafico-top-10"), {
        type: "bar",
        data: {
            labels: top10.map(item => item.municipio),
            datasets: [{
                label: "Solicitações atendidas",
                data: top10.map(item =>
                    Number(item.solicitacoes_atendidas)
                ),
                backgroundColor: "#287a59",
                borderRadius: 6
            }]
        },
        options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });


    // GRÁFICO 2: ATENDIDAS X PENDENTES
    const totalSolicitacoes = municipios.reduce(
        (soma, item) => soma + Number(item.solicitacoes || 0),
        0
    );

    const totalAtendidas = municipios.reduce(
        (soma, item) => soma + Number(item.solicitacoes_atendidas || 0),
        0
    );

    const pendentes = Math.max(
        0,
        totalSolicitacoes - totalAtendidas
    );

    new Chart(document.getElementById("grafico-solicitacoes"), {
        type: "doughnut",
        data: {
            labels: ["Atendidas", "Não atendidas"],
            datasets: [{
                data: [totalAtendidas, pendentes],
                backgroundColor: ["#287a59", "#e6a23c"],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });


    // GRÁFICO 3: ÍNDICE DE ATENDIMENTO
    const melhoresIndices = [...municipios]
        .filter(item => Number(item.solicitacoes) > 0)
        .sort((a, b) =>
            Number(b.indice_percentual) -
            Number(a.indice_percentual)
        )
        .slice(0, 10);

    new Chart(document.getElementById("grafico-atendimento"), {
        type: "bar",
        data: {
            labels: melhoresIndices.map(item => item.municipio),
            datasets: [{
                label: "Índice de atendimento (%)",
                data: melhoresIndices.map(item =>
                    Number(item.indice_percentual)
                ),
                backgroundColor: "#3979a5",
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        callback: valor => valor + "%"
                    }
                }
            }
        }
    });

}
// ABRIR DETALHES DO MUNICÍPIO
function abrirDetalhesMunicipio(municipio) {

    document.getElementById("modal-nome").textContent =
        municipio.municipio;

    document.getElementById("detalhe-posicao").textContent =
        municipio.posicao;

    document.getElementById("detalhe-documentos").textContent =
        formatarNumero(municipio.documentos_habilitados);

    document.getElementById("detalhe-indice").textContent =
        formatarNumero(municipio.indice_atendimento);

    document.getElementById("detalhe-tempo").textContent =
        formatarNumero(municipio.tempo_analise);

    document.getElementById("detalhe-total").textContent =
        formatarNumero(municipio.total);

    document.getElementById("detalhe-solicitacoes").textContent =
        formatarNumero(municipio.solicitacoes);

    document.getElementById("detalhe-atendidas").textContent =
        formatarNumero(municipio.solicitacoes_atendidas);

    document.getElementById("detalhe-percentual").textContent =
        formatarPercentual(municipio.indice_percentual);

    document.getElementById("modal-municipio").classList.add("aberto");
}


// FECHAR JANELA DE DETALHES
function fecharDetalhesMunicipio() {
    document.getElementById("modal-municipio").classList.remove("aberto");
}


// BOTÕES DE FECHAMENTO
document.getElementById("fechar-modal").addEventListener("click", fecharDetalhesMunicipio);

document.getElementById("botao-voltar").addEventListener("click", fecharDetalhesMunicipio);


// FECHAR AO CLICAR FORA DA JANELA
document.getElementById("modal-municipio").addEventListener("click", function(event) {
    if (event.target === this) {
        fecharDetalhesMunicipio();
    }
});


// FECHAR AO PRESSIONAR ESC
document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        fecharDetalhesMunicipio();
    }
});