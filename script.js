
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

        .then(dados => {

            const resultado = document.getElementById("resultadoPokemon");

            const imagem = dados.sprites.other["official-artwork"].front_default
                || dados.sprites.front_default;

            resultado.innerHTML = `
                <h2>${dados.name}</h2>

                <img src="${imagem}" alt="${dados.name}">

                <p>Número: #${String(dados.id).padStart(3, "0")}</p>

                <p>Altura: ${(dados.height / 10).toFixed(1)} m</p>

                <p>Peso: ${(dados.weight / 10).toFixed(1)} kg</p>

                <div class="tipos">
                    ${dados.types.map(tipo => `
                        <span class="tipo tipo-${tipo.type.name}">
                            ${tipo.type.name}
                        </span>
                    `).join("")}
                </div>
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