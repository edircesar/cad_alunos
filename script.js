// !!! IMPORTANTE !!!
// COLE AQUI A "URL DO APP DA WEB" (A MESMA DE ANTES)
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwTy6RGwETiy9ZA0me94ggHksw9iFEpkEdtuA5EX66A1QdvKSdoTW6UpDd8tnx4-BuF/exec";

// --- Seletores do DOM ---
const form = document.getElementById('aluno-form');
const formTitle = document.getElementById('form-title');
const btnSalvar = document.getElementById('btn-salvar');
const btnCancelar = document.getElementById('btn-cancelar');
const loadingSpinner = document.getElementById('loading-spinner');
const formMensagem = document.getElementById('form-mensagem');
const listaAlunosDiv = document.getElementById('lista-alunos');

// --- Estado da Aplicação ---
let modoEdicao = false;
let linhaEmEdicao = null;

// --- Funções ---

/**
 * Reseta o formulário para o modo "Adicionar".
 */
function resetarFormulario() {
    form.reset();
    formTitle.textContent = "Adicionar Novo Aluno";
    btnSalvar.textContent = "Salvar Aluno";
    btnCancelar.style.display = "none";
    formMensagem.textContent = "";
    modoEdicao = false;
    linhaEmEdicao = null;
}

/**
 * Preenche o formulário com dados do aluno para edição.
 */
function popularFormularioParaEdicao(aluno) {
    document.getElementById('nome').value = aluno['Nome do Aluno'];
    document.getElementById('curso').value = aluno['Curso'];
    document.getElementById('valor').value = aluno['Valor do Curso'];
    
    // Atualiza o estado
    modoEdicao = true;
    linhaEmEdicao = aluno.rowNumber;
    
    // Atualiza a UI do formulário
    formTitle.textContent = "Editar Aluno";
    btnSalvar.textContent = "Atualizar Aluno";
    btnCancelar.style.display = "inline-block";
    
    // Rola a página para o topo para focar no formulário
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Função para CARREGAR e EXIBIR os alunos da planilha.
 */
async function carregarAlunos() {
    listaAlunosDiv.innerHTML = "<p>Carregando alunos...</p>";
    
    try {
        const response = await fetch(SCRIPT_URL);
        const result = await response.json();

        if (result.status === "success") {
            listaAlunosDiv.innerHTML = ""; // Limpa a lista
            if (result.data.length === 0) {
                listaAlunosDiv.innerHTML = "<p>Nenhum aluno cadastrado.</p>";
                return;
            }

            result.data.forEach(aluno => {
                const card = document.createElement('div');
                card.className = 'aluno-card';
                // Armazena o número da linha no próprio elemento (útil, mas não usaremos aqui)
                // card.dataset.row = aluno.rowNumber; 
                
                card.innerHTML = `
                    <h3>${aluno['Nome do Aluno']}</h3>
                    <p><strong>Curso:</strong> ${aluno['Curso']}</p>
                    <p><strong>Valor:</strong> R$ ${parseFloat(aluno['Valor do Curso']).toFixed(2)}</p>
                    <div class="card-actions">
                        <button class="btn-editar">Editar</button>
                        <button class="btn-excluir">Excluir</button>
                    </div>
                `;
                
                // Adiciona os event listeners para os botões criados
                card.querySelector('.btn-editar').addEventListener('click', () => {
                    popularFormularioParaEdicao(aluno);
                });
                
                card.querySelector('.btn-excluir').addEventListener('click', () => {
                    excluirAluno(aluno.rowNumber);
                });

                listaAlunosDiv.appendChild(card);
            });
        } else {
            listaAlunosDiv.innerHTML = `<p style="color: red;">Erro ao carregar alunos: ${result.message}</p>`;
        }
    } catch (error) {
        listaAlunosDiv.innerHTML = `<p style="color: red;">Erro de conexão: ${error.message}</p>`;
    }
}

/**
 * Função para ENVIAR (POST) um novo aluno (CRIAR ou ATUALIZAR).
 */
async function salvarOuAtualizarAluno(event) {
    event.preventDefault(); 

    // Pega os dados do formulário
    const dadosDoFormulario = {
        nome: document.getElementById('nome').value,
        curso: document.getElementById('curso').value,
        valor: document.getElementById('valor').value
    };

    // Mostra o spinner e desabilita o botão
    loadingSpinner.style.display = 'inline-block';
    btnSalvar.disabled = true;
    formMensagem.textContent = "";

    // Define o payload (o que será enviado)
    let payload = {};
    if (modoEdicao) {
        payload = {
            action: "update",
            rowNumber: linhaEmEdicao,
            data: dadosDoFormulario
        };
    } else {
        payload = {
            action: "create",
            data: dadosDoFormulario
        };
    }

    try {
        const response = await fetch(SCRIPT_URL, {
            method: 'POST',
            body: JSON.stringify(payload),
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        });

        const result = await response.json();

        if (result.status === "success") {
            formMensagem.textContent = result.message;
            formMensagem.style.color = "green";
            resetarFormulario(); // Reseta o formulário
            carregarAlunos(); // Atualiza a lista
        } else {
            formMensagem.textContent = `Erro ao salvar: ${result.message}`;
            formMensagem.style.color = "red";
        }
    } catch (error) {
        formMensagem.textContent = `Erro de conexão: ${error.message}`;
        formMensagem.style.color = "red";
    } finally {
        loadingSpinner.style.display = 'none';
        btnSalvar.disabled = false;
    }
}

/**
 * Função para EXCLUIR um aluno.
 */
async function excluirAluno(rowNumber) {
    // Confirmação de segurança
    if (!confirm('Tem certeza que deseja excluir este aluno? Esta ação não pode ser desfeita.')) {
        return;
    }

    // (Opcional: mostrar um loading específico no card)
    formMensagem.textContent = "Excluindo...";
    formMensagem.style.color = "orange";
    
    const payload = {
        action: "delete",
        rowNumber: rowNumber
    };

    try {
        const response = await fetch(SCRIPT_URL, {
            method: 'POST',
            body: JSON.stringify(payload),
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        });

        const result = await response.json();

        if (result.status === "success") {
            formMensagem.textContent = result.message;
            formMensagem.style.color = "green";
            carregarAlunos(); // Atualiza a lista
        } else {
            formMensagem.textContent = `Erro ao excluir: ${result.message}`;
            formMensagem.style.color = "red";
        }
    } catch (error) {
        formMensagem.textContent = `Erro de conexão: ${error.message}`;
        formMensagem.style.color = "red";
    }
}


// --- Event Listeners Iniciais ---

// 1. Carrega os alunos assim que a página é aberta
document.addEventListener('DOMContentLoaded', carregarAlunos);

// 2. Salva ou Atualiza o aluno quando o formulário é enviado
form.addEventListener('submit', salvarOuAtualizarAluno);

// 3. Cancela a edição
btnCancelar.addEventListener('click', resetarFormulario);