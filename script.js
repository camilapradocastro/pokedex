
// ======================================
// 1. ELEMENTOS DO HTML
// ======================================

const botao = document.getElementById("buscarPokemon");
const campo = document.getElementById("nomePokemon");
const listaPokemon = document.getElementById("listaPokemon");
const listaFavoritos = document.getElementById("listaFavoritos");
const botaoCarregarMais = document.getElementById("carregarMais");
const contadorPokemon = document.getElementById("contadorPokemon");


// ======================================
// 2. SISTEMA DE FAVORITOS
// ======================================

let favoritos = JSON.parse(localStorage.getItem("meusFavoritos")) || [];

function mostrarFavoritos() {

    listaFavoritos.innerHTML = "";

    favoritos.forEach(pokemon => {

        const card = document.createElement("div");

        card.classList.add("card-pokemon");
        card.addEventListener("click", function(event) {

    if (event.target.closest(".botao-favorito")) {
        return;
    }

    fetch(`https://pokeapi.co/api/v2/pokemon/${pokemon.id}`)
        .then(resposta => resposta.json())
        .then(detalhes => {
            abrirDetalhes(detalhes);
        })
        .catch(erro => {
            console.log("Erro ao abrir detalhes:", erro);
        });

});

        card.innerHTML = `
            <h3>#${String(pokemon.id).padStart(3, "0")}</h3>

            <img src="${pokemon.imagem}" alt="${pokemon.name}">

            <h3>${pokemon.name}</h3>

            <p>${pokemon.types.join(", ")}</p>

            <button class="botao-favorito">
                ★ Remover dos favoritos
            </button>
        `;

        const botaoRemover = card.querySelector(".botao-favorito");

        botaoRemover.addEventListener("click", function() {

            favoritos = favoritos.filter(item => item.id !== pokemon.id);

            localStorage.setItem("meusFavoritos", JSON.stringify(favoritos));

            mostrarFavoritos();

        });

        listaFavoritos.appendChild(card);

    });

}

// Mostrar favoritos salvos ao abrir a página
mostrarFavoritos();


// ======================================
// SISTEMA DE LINHA EVOLUTIVA
// ======================================

async function buscarLinhaEvolutiva(pokemon) {

    try {

        // Buscar a espécie do Pokémon
        const respostaEspecie = await fetch(pokemon.species.url);
        const especie = await respostaEspecie.json();

        // Buscar a cadeia evolutiva
        const respostaEvolucao = await fetch(especie.evolution_chain.url);
        const dadosEvolucao = await respostaEvolucao.json();

        return dadosEvolucao.chain;

    } catch (erro) {

        console.log("Erro ao buscar evolução:", erro);
        return null;

    }

}

// Organizar todas as evoluções em uma lista
function organizarEvolucoes(cadeia) {

    const evolucoes = [];

    function percorrerEvolucoes(pokemon) {

        evolucoes.push(pokemon.species.name);

        pokemon.evolves_to.forEach(evolucao => {
            percorrerEvolucoes(evolucao);
        });

    }

    percorrerEvolucoes(cadeia);

    return evolucoes;
}


// Criar a apresentação visual da linha evolutiva
async function mostrarLinhaEvolutiva(pokemon) {

    const cadeia = await buscarLinhaEvolutiva(pokemon);

    if (!cadeia) {
        return "<p>Não foi possível carregar a linha evolutiva.</p>";
    }

    const nomesEvolucoes = organizarEvolucoes(cadeia);

    const cardsEvolucao = await Promise.all(
        nomesEvolucoes.map(async nome => {

            const resposta = await fetch(
                `https://pokeapi.co/api/v2/pokemon/${nome}`
            );

            const dados = await resposta.json();

            const imagem =
                dados.sprites.other["official-artwork"].front_default ||
                dados.sprites.front_default;

            return `
                <div class="card-evolucao">
                    <img src="${imagem}" alt="${dados.name}">
                    <h4>${dados.name}</h4>
                    <p>#${String(dados.id).padStart(3, "0")}</p>
                </div>
            `;

        })
    );

    return `
        <div class="linha-evolutiva">
            <h3>🔄 Evolução</h3>
            <div class="evolucoes-container">
             ${cardsEvolucao.join('<span class="seta-evolucao">➜</span>')}
            </div>
        </div>
    `;
}

 // ======================================
 // 3. PESQUISAR UM POKÉMON
 // ======================================

botao.addEventListener("click", function() {

    const nomePokemon = campo.value.toLowerCase().trim();

    if (nomePokemon === "") {
        alert("Digite o nome de um Pokémon!");
        return;
    }

    fetch(`https://pokeapi.co/api/v2/pokemon/${nomePokemon}`)

        .then(resposta => {

            if (!resposta.ok) {
                throw new Error("Pokémon não encontrado!");
            }

            return resposta.json();

        })

        .then(async dados => {
// Buscar a linha evolutiva
const linhaEvolutiva = await mostrarLinhaEvolutiva(dados);
// Buscar as relações de dano dos tipos do Pokémon
const consultasTipos = dados.types.map(tipo => {

    return fetch(tipo.type.url)
        .then(resposta => resposta.json());

});

const dadosTipos = await Promise.all(consultasTipos);

// Organizar as relações de dano
const multiplicadores = {};

dadosTipos.forEach(tipo => {

    const relacoes = tipo.damage_relations;

    relacoes.double_damage_from.forEach(item => {
        multiplicadores[item.name] =
            (multiplicadores[item.name] || 1) * 2;
    });

    relacoes.half_damage_from.forEach(item => {
        multiplicadores[item.name] =
            (multiplicadores[item.name] || 1) * 0.5;
    });

    relacoes.no_damage_from.forEach(item => {
        multiplicadores[item.name] = 0;
    });

});

// Separar fraquezas, resistências e imunidades
const fraquezas = [];
const resistencias = [];
const imunidades = [];

Object.entries(multiplicadores).forEach(([tipo, valor]) => {

    if (valor === 0) {
        imunidades.push(tipo);
    } else if (valor > 1) {
        fraquezas.push(tipo);
    } else if (valor < 1) {
        resistencias.push(tipo);
    }

});

            const resultado = document.getElementById("resultadoPokemon");

            const imagem = dados.sprites.other["official-artwork"].front_default
                || dados.sprites.front_default;

            // Organizar os atributos de batalha
            const atributos = [
                { nome: "HP", chave: "hp" },
                { nome: "Ataque", chave: "attack" },
                { nome: "Defesa", chave: "defense" },
                { nome: "Ataque especial", chave: "special-attack" },
                { nome: "Defesa especial", chave: "special-defense" },
                { nome: "Velocidade", chave: "speed" }
            ];

           
// Criar lista de atributos com barras visuais
const listaAtributos = atributos.map(atributo => {

    const valor = dados.stats.find(
        item => item.stat.name === atributo.chave
    ).base_stat;

    const porcentagem = (valor / 255) * 100;
let corBarra = "baixo";

if (valor > 30 && valor <= 70) {
    corBarra = "medio";
} else if (valor > 70) {
    corBarra = "alto";
}
    return `
        <div class="atributo-individual">

            <div class="atributo-individual-info">
                <strong>${atributo.nome}</strong>
                <span>${valor}</span>
            </div>

            <div class="atributo-individual-fundo">
                <div
                    class="atributo-individual-barra ${corBarra}"
                    style="width: ${porcentagem}%">
                </div>
            </div>

        </div>
    `;

}).join("");


            // Organizar habilidades
            const habilidades = dados.abilities.map(item => {
                return item.ability.name;
            }).join(", ");

            // Mostrar ficha completa
            resultado.innerHTML = `

                <h2>${dados.name}</h2>

                <img src="${imagem}" alt="${dados.name}">

                <p>Número: #${String(dados.id).padStart(3, "0")}</p>

                <p>Altura: ${(dados.height / 10).toFixed(1)} m</p>

                <p>Peso: ${(dados.weight / 10).toFixed(1)} kg</p>

                <p>
                    <strong>Experiência-base:</strong>
                    ${dados.base_experience ?? "Não disponível"}
                </p>

                <div class="tipos">
                    ${dados.types.map(tipo => `
                        <span class="tipo tipo-${tipo.type.name}">
                            ${tipo.type.name}
                        </span>
                    `).join("")}
                </div>
<h3>🛡️ Fraquezas e resistências</h3>

<div id="fraquezasResistencias">

    <h4>🔴 Fraquezas</h4>
    <div class="tipos">
        ${fraquezas.length
            ? fraquezas.map(tipo => `
                <span class="tipo tipo-${tipo}">${tipo}</span>
            `).join("")
            : "<p>Nenhuma fraqueza</p>"
        }
    </div>

    <h4>🟢 Resistências</h4>
    <div class="tipos">
        ${resistencias.length
            ? resistencias.map(tipo => `
                <span class="tipo tipo-${tipo}">${tipo}</span>
            `).join("")
            : "<p>Nenhuma resistência</p>"
        }
    </div>

    <h4>⚪ Imunidades</h4>
    <div class="tipos">
        ${imunidades.length
            ? imunidades.map(tipo => `
                <span class="tipo tipo-${tipo}">${tipo}</span>
            `).join("")
            : "<p>Nenhuma imunidade</p>"
        }
    </div>

</div>
                <h3>⚔️ Atributos de batalha</h3>

                <div class="atributos-pokemon">
                    ${listaAtributos}
                </div>

                <h3>✨ Habilidades</h3>

                <p>${habilidades}</p>
${linhaEvolutiva}
            `;

        })

        .catch(erro => {

            alert("Não encontramos esse Pokémon. Tente novamente!");

            console.log(erro);

        });

});


// ======================================
// 4. PESQUISAR USANDO ENTER
// ======================================

campo.addEventListener("keydown", function(event) {

    if (event.key === "Enter") {
        botao.click();
    }

});


// ======================================
// 5. BOTÃO LIMPAR
// ======================================

const botaoLimpar = document.getElementById("limparPokemon");

botaoLimpar.addEventListener("click", function() {

    campo.value = "";

    document.getElementById("resultadoPokemon").innerHTML = "";

});


// ======================================
// 6. CARREGAR A COLEÇÃO DE POKÉMON
// ======================================

let offsetPokemon = 0;
let todosPokemons = [];

function carregarPokemon() {

    fetch(`https://pokeapi.co/api/v2/pokemon?limit=20&offset=${offsetPokemon}`)

        .then(resposta => resposta.json())

        .then(dados => {

            // Organizar os resultados pelo número
            dados.results.sort((a, b) => {

                const numeroA = Number(a.url.split("/").filter(Boolean).pop());
                const numeroB = Number(b.url.split("/").filter(Boolean).pop());

                return numeroA - numeroB;

            }).forEach(pokemon => {

                fetch(pokemon.url)

                    .then(resposta => resposta.json())

                    .then(detalhes => {

                        const card = document.createElement("div");

                        card.classList.add("card-pokemon");
                            card.addEventListener("click", function(event) {

    // Não abrir a ficha quando clicar em Favoritar
    if (event.target.closest(".botao-favorito")) {
        return;
    }

    abrirDetalhes(detalhes);

});

                        const imagem = detalhes.sprites.other["official-artwork"].front_default
                            || detalhes.sprites.front_default;

                        card.innerHTML = `
                            <h3>#${String(detalhes.id).padStart(3, "0")}</h3>

                            <img src="${imagem}" alt="${detalhes.name}">

                            <h3>${detalhes.name}</h3>

                            <p>
                              <div class="tipos">
    ${detalhes.types.map(tipo => `
        <span class="tipo tipo-${tipo.type.name}">
            ${tipo.type.name}
        </span>
    `).join("")}
</div>
                            </p>

                            <button class="botao-favorito">
                                ☆ Favoritar
                            </button>
                        `;


                        // ======================================
                        // 7. FAVORITAR E REMOVER FAVORITOS
                        // ======================================

                        const botaoFavorito = card.querySelector(".botao-favorito");

                        const jaFavorito = favoritos.some(
                            pokemon => pokemon.id === detalhes.id
                        );

                        botaoFavorito.textContent = jaFavorito
                            ? "★ Favoritado"
                            : "☆ Favoritar";

                        botaoFavorito.addEventListener("click", function() {

                            const indice = favoritos.findIndex(
                                pokemon => pokemon.id === detalhes.id
                            );

                            if (indice === -1) {

                                favoritos.push({

                                    id: detalhes.id,
                                    name: detalhes.name,
                                    imagem: imagem,
                                    types: detalhes.types.map(
                                        tipo => tipo.type.name
                                    )

                                });

                            } else {

                                favoritos.splice(indice, 1);

                            }

                            // Salvar no navegador
                            localStorage.setItem(
                                "meusFavoritos",
                                JSON.stringify(favoritos)
                            );

                            // Atualizar a área de favoritos
                            mostrarFavoritos();

                            // Atualizar a estrela
                            botaoFavorito.textContent = indice === -1
                                ? "★ Favoritado"
                                : "☆ Favoritar";

                        });


                        // Adicionar cartão à coleção
                        listaPokemon.appendChild(card);
const tiposPokemon = detalhes.types.map(tipo => tipo.type.name);

todosPokemons.push({
    id: detalhes.id,
    tipos: tiposPokemon,
    elemento: card
});

                        // Organizar cartões por número
                        const cards = Array.from(listaPokemon.children);

                        cards.sort((a, b) => {

                            const numeroA = Number(
                                a.querySelector("h3").textContent.replace("#", "")
                            );

                            const numeroB = Number(
                                b.querySelector("h3").textContent.replace("#", "")
                            );

                            return numeroA - numeroB;

                        });

                        cards.forEach(card => {
                            listaPokemon.appendChild(card);
                        });


                        // Atualizar contador
                        contadorPokemon.textContent =
                            `Pokémon carregados: ${listaPokemon.children.length}`;

                    });

            });

        })

        .catch(erro => {
            console.log("Erro ao carregar Pokémon:", erro);
        });

}


// ======================================
// 8. BOTÃO CARREGAR MAIS
// ======================================

botaoCarregarMais.addEventListener("click", function() {

    offsetPokemon += 20;

    carregarPokemon();

});


// ======================================
// 9. CARREGAMENTO INICIAL
// ======================================

carregarPokemon();
const filtroTipo = document.getElementById("filtroTipo");

filtroTipo.addEventListener("change", function() {

    const tipoSelecionado = filtroTipo.value;

    todosPokemons.forEach(pokemon => {

        if (
            tipoSelecionado === "todos" ||
            pokemon.tipos.includes(tipoSelecionado)
        ) {
            pokemon.elemento.style.display = "";
        } else {
            pokemon.elemento.style.display = "none";
        }

    });

});
function abrirDetalhes(pokemon) {

    const modal = document.getElementById("modalPokemon");
    const detalhesPokemon = document.getElementById("detalhesPokemon");

    const imagem = pokemon.sprites.other["official-artwork"].front_default
        || pokemon.sprites.front_default;

    detalhesPokemon.innerHTML = `
        <h2>${pokemon.name}</h2>

        <img src="${imagem}" alt="${pokemon.name}">

        <p>Número: #${String(pokemon.id).padStart(3, "0")}</p>

        <p>Altura: ${(pokemon.height / 10).toFixed(1)} m</p>

        <p>Peso: ${(pokemon.weight / 10).toFixed(1)} kg</p>

        <p>Experiência-base: ${pokemon.base_experience ?? "Não disponível"}</p>

        <h3>Habilidades</h3>

        <p>
            ${pokemon.abilities.map(item => item.ability.name).join(", ")}
        </p>

        <div class="tipos">
            ${pokemon.types.map(tipo => `
                <span class="tipo tipo-${tipo.type.name}">
                    ${tipo.type.name}
                </span>
            `).join("")}
        </div>
    `;

    modal.style.display = "flex";
}


function fecharDetalhes() {
    document.getElementById("modalPokemon").style.display = "none";
}

// Fechar pelo botão X
document.getElementById("fecharModal").addEventListener("click", function(event) {
    event.stopPropagation();
    fecharDetalhes();
});

// Fechar ao clicar fora da ficha
document.getElementById("modalPokemon").addEventListener("click", function(event) {
    if (event.target.id === "modalPokemon") {
        fecharDetalhes();
    }
});

// ======================================
// COMPARADOR DE POKÉMON
// ======================================


 // ======================================
 // COMPARADOR DE POKÉMON
 // ======================================

const botaoComparar = document.getElementById("compararPokemon");

botaoComparar.addEventListener("click", function() {

    const nomePokemon1 = document.getElementById("pokemon1").value.toLowerCase().trim();
    const nomePokemon2 = document.getElementById("pokemon2").value.toLowerCase().trim();

    const resultado = document.getElementById("resultadoComparacao");

    if (nomePokemon1 === "" || nomePokemon2 === "") {
        alert("Digite o nome dos dois Pokémon!");
        return;
    }

    Promise.all([
        fetch(`https://pokeapi.co/api/v2/pokemon/${nomePokemon1}`),
        fetch(`https://pokeapi.co/api/v2/pokemon/${nomePokemon2}`)
    ])

    .then(respostas => {

        if (!respostas[0].ok || !respostas[1].ok) {
            throw new Error("Pokémon não encontrado!");
        }

        return Promise.all(respostas.map(resposta => resposta.json()));

    })

    .then(pokemons => {

        const pokemon1 = pokemons[0];
        const pokemon2 = pokemons[1];

        const imagem1 = pokemon1.sprites.other["official-artwork"].front_default
            || pokemon1.sprites.front_default;

        const imagem2 = pokemon2.sprites.other["official-artwork"].front_default
            || pokemon2.sprites.front_default;

        const altura1 = pokemon1.height / 10;
        const altura2 = pokemon2.height / 10;

        const peso1 = pokemon1.weight / 10;
        const peso2 = pokemon2.weight / 10;

        const experiencia1 = pokemon1.base_experience;
        const experiencia2 = pokemon2.base_experience;

        // Buscar atributos de batalha
        function pegarAtributo(pokemon, nome) {
            const atributo = pokemon.stats.find(
                item => item.stat.name === nome
            );

            return atributo ? atributo.base_stat : 0;
        }

        const atributos = [
    { nome: "HP", chave: "hp" },
    { nome: "Ataque", chave: "attack" },
    { nome: "Defesa", chave: "defense" },
    { nome: "Ataque especial", chave: "special-attack" },
    { nome: "Defesa especial", chave: "special-defense" },
    { nome: "Velocidade", chave: "speed" }
];

        function destacarMaior(valor1, valor2, indice) {

            if (valor1 === valor2) {
                return "empate";
            }

            if (indice === 1 && valor1 > valor2) {
                return "maior";
            }

            if (indice === 2 && valor2 > valor1) {
                return "maior";
            }

            return "";
        }

        const tipos1 = pokemon1.types.map(tipo => tipo.type.name).join(", ");
        const tipos2 = pokemon2.types.map(tipo => tipo.type.name).join(", ");

        let linhasBatalha = "";
        let barrasBatalha = "";
let vitoriasPokemon1 = 0;
let vitoriasPokemon2 = 0;
let empates = 0;

        atributos.forEach(atributo => {

            
            const valor1 = pegarAtributo(pokemon1, atributo.chave);
            const valor2 = pegarAtributo(pokemon2, atributo.chave);
if (valor1 > valor2) {
    vitoriasPokemon1++;
} else if (valor2 > valor1) {
    vitoriasPokemon2++;
} else {
    empates++;
}
            linhasBatalha += `
                <tr>
                    <td>${atributo.nome}</td>

                    <td class="${destacarMaior(valor1, valor2, 1)}">
                        ${valor1}
                    </td>

                    <td class="${destacarMaior(valor1, valor2, 2)}">
                        ${valor2}
                    </td>
                </tr>
            `;
// Criar barras visuais dos atributos
const porcentagem1 = (valor1 / 255) * 100;
const porcentagem2 = (valor2 / 255) * 100;

barrasBatalha += `
    <div class="linha-barras">

        <h4>${atributo.nome}</h4>

        <div class="barras-pokemon">

            <div class="barra-container">
                <div class="barra barra-pokemon1"
                     style="width: ${porcentagem1}%"></div>
                <span>${valor1}</span>
            </div>

            <div class="barra-container">
                <div class="barra barra-pokemon2"
                     style="width: ${porcentagem2}%"></div>
                <span>${valor2}</span>
            </div>

        </div>

    </div>
`;
        });
// Criar o resultado da comparação
let placar = "";

if (vitoriasPokemon1 > vitoriasPokemon2) {

    placar = `
        <h3>🏆 ${pokemon1.name} venceu!</h3>
        <p>${vitoriasPokemon1} vitórias contra ${vitoriasPokemon2}</p>
        <p>Empates: ${empates}</p>
    `;

} else if (vitoriasPokemon2 > vitoriasPokemon1) {

    placar = `
        <h3>🏆 ${pokemon2.name} venceu!</h3>
        <p>${vitoriasPokemon2} vitórias contra ${vitoriasPokemon1}</p>
        <p>Empates: ${empates}</p>
    `;

} else {

    placar = `
        <h3>🤝 Empate!</h3>
        <p>Os dois Pokémon tiveram ${empates} atributos empatados.</p>
        <p>Vitórias de cada um: ${vitoriasPokemon1}</p>
    `;

}
        resultado.innerHTML = `

            <div class="comparacao-pokemons">

                <div class="comparacao-cabecalho">

                    <div class="pokemon-comparado">
                        <h3>${pokemon1.name}</h3>
                        <img src="${imagem1}" alt="${pokemon1.name}">
                        <p>#${String(pokemon1.id).padStart(3, "0")}</p>
                    </div>

                    <div class="pokemon-comparado">
                        <h3>${pokemon2.name}</h3>
                        <img src="${imagem2}" alt="${pokemon2.name}">
                        <p>#${String(pokemon2.id).padStart(3, "0")}</p>
                    </div>

                </div>

                <h3 class="titulo-atributos">📊 Comparação de atributos</h3>
                <h3 class="titulo-atributos">⚔️ Gráfico de atributos</h3>
<div class="legenda-barras">
    <span>
        <i class="cor-pokemon1"></i>
        ${pokemon1.name}
    </span>

    <span>
        <i class="cor-pokemon2"></i>
        ${pokemon2.name}
    </span>
</div>
<div class="grafico-comparacao">
    ${barrasBatalha}
</div>

                <table class="tabela-comparacao">

                    <thead>
                        <tr>
                            <th>Atributo</th>
                            <th>${pokemon1.name}</th>
                            <th>${pokemon2.name}</th>
                        </tr>
                    </thead>

                    <tbody>

                        <tr>
                            <td>Altura</td>
                            <td class="${destacarMaior(altura1, altura2, 1)}">${altura1.toFixed(1)} m</td>
                            <td class="${destacarMaior(altura1, altura2, 2)}">${altura2.toFixed(1)} m</td>
                        </tr>

                        <tr>
                            <td>Peso</td>
                            <td class="${destacarMaior(peso1, peso2, 1)}">${peso1.toFixed(1)} kg</td>
                            <td class="${destacarMaior(peso1, peso2, 2)}">${peso2.toFixed(1)} kg</td>
                        </tr>

                        <tr>
                            <td>Experiência-base</td>
                            <td class="${destacarMaior(experiencia1, experiencia2, 1)}">${experiencia1 ?? "Não disponível"}</td>
                            <td class="${destacarMaior(experiencia1, experiencia2, 2)}">${experiencia2 ?? "Não disponível"}</td>
                        </tr>

                        ${linhasBatalha}

                        <tr>
                            <td>Tipos</td>
                            <td>${tipos1}</td>
                            <td>${tipos2}</td>
                        </tr>

                    </tbody>

                </table>
<div class="placar-comparacao">
    ${placar}
</div>
                <p class="legenda-comparacao">
                    🏆 O destaque verde indica o maior valor. Empates aparecem em amarelo.
                </p>

            </div>

        `;

    })

    .catch(erro => {

        alert("Não encontramos um dos Pokémon. Confira os nomes!");

        console.log(erro);

    });

});
// Permitir comparar pressionando Enter
document.getElementById("pokemon1").addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        botaoComparar.click();
    }
});

document.getElementById("pokemon2").addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        botaoComparar.click();
    }
});

 // ======================================
 // BOTÃO LIMPAR COMPARAÇÃO
 // ======================================

const botaoLimparComparacao = document.getElementById("limparComparacao");

botaoLimparComparacao.addEventListener("click", function() {

    // Limpar os campos dos Pokémon
    document.getElementById("pokemon1").value = "";
    document.getElementById("pokemon2").value = "";

    // Limpar tabela, gráfico e placar
    document.getElementById("resultadoComparacao").innerHTML = "";

});
