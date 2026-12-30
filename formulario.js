// Chave do Web3Forms: indica para que email vão os pedidos. É pública, pode ficar aqui.
const CHAVE = '778dce18-30cd-4791-98a6-130f2af5e57f';

const form = document.getElementById('form');
const erro = document.getElementById('erro');
const enviar = document.getElementById('enviar');
const rotulo = document.getElementById('rotulo-mensagem');
const TIPOS = {
  orcamento: { botao: 'Pedir orçamento', mensagem: 'Mensagem (opcional)', assunto: 'Pedido de orçamento' },
  assistencia: { botao: 'Pedir assistência', mensagem: 'O que se passa com a máquina?', assunto: 'Pedido de assistência' },
  ligar: { botao: 'Pedir chamada', mensagem: 'Mensagem (opcional)', assunto: 'Pedido de chamada' }
};
let tipo = 'orcamento';

function mostrarErro(texto) {
  erro.textContent = texto;
  erro.hidden = !texto;
}

function escolher(novo) {
  tipo = novo;
  document.querySelectorAll('.tipo').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tipo === tipo)));
  document.querySelectorAll('[data-so]').forEach((f) => {
    f.hidden = f.disabled = f.dataset.so !== tipo;
  });
  enviar.textContent = TIPOS[tipo].botao;
  rotulo.textContent = TIPOS[tipo].mensagem;
  mostrarErro('');
}

document.querySelectorAll('[data-tipo]').forEach((el) => el.addEventListener('click', () => {
  escolher(el.dataset.tipo);
  if (el.dataset.maquina) form.elements.maquina.value = el.dataset.maquina;
}));

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const d = new FormData(form);
  const valor = (n) => String(d.get(n) || '').trim();
  if (!valor('nome')) { mostrarErro('Escreva o seu nome.'); form.elements.nome.focus(); return; }
  if (valor('telefone').replace(/\D/g, '').length < 9) {
    mostrarErro('Escreva um telefone com pelo menos 9 dígitos.');
    form.elements.telefone.focus();
    return;
  }

  const dados = {
    access_key: CHAVE,
    from_name: 'Site Maquimaaf',
    subject: TIPOS[tipo].assunto + ': ' + valor('nome'),
    botcheck: form.elements.botcheck.checked,
    Pedido: TIPOS[tipo].assunto,
    Nome: valor('nome'),
    Telefone: valor('telefone')
  };
  const extra = { maquina: 'Produto', marca: 'Marca e modelo', local: 'Localidade', hora: 'Quando ligar', mensagem: 'Mensagem' };
  for (const [n, nome] of Object.entries(extra)) if (valor(n)) dados[nome] = valor(n);
  const url = new URLSearchParams(location.search);
  for (const p of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid']) {
    if (url.get(p)) dados[p] = url.get(p);
  }

  mostrarErro('');
  enviar.disabled = true;
  enviar.textContent = 'A enviar…';
  try {
    const r = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(dados)
    });
    const resposta = await r.json();
    if (!r.ok || !resposta.success) throw new Error(resposta.message);
    location.href = 'obrigado.html?pedido=' + tipo;
  } catch (falha) {
    console.error(falha);
    mostrarErro('Não foi possível enviar o pedido. Tente novamente ou ligue 253 572 026.');
    enviar.disabled = false;
    enviar.textContent = TIPOS[tipo].botao;
  }
});

// Carrossel dos acessórios: anda sozinho e pára enquanto a pessoa mexe.
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
let c = null, sentido = 1, espera = 0, pos = 0, antes = Date.now(), salto = 0;
const tocar = () => { espera = Date.now() + 2500; };
setInterval(() => {
  const agora = Date.now(), passou = Math.min(agora - antes, 60);
  antes = agora;
  const atual = document.getElementById('acessorios');
  if (!atual) return;
  if (atual !== c) {
    c = atual;
    pos = c.scrollLeft;
    ['pointerdown', 'touchmove', 'wheel', 'keydown'].forEach((t) => c.addEventListener(t, tocar, { passive: true }));
  }
  const fim = c.scrollWidth - c.clientWidth;
  if (fim <= 8 || agora < espera) return;
  if (Math.abs(c.scrollLeft - pos) > 2) pos = c.scrollLeft;
  if (calmo.matches) {
    // Com as animações reduzidas não desliza: muda de acessório de 3 em 3 segundos.
    if (agora - salto < 3000) return;
    salto = agora;
    pos += sentido * (c.children[1].offsetLeft - c.children[0].offsetLeft);
  } else {
    pos += sentido * passou * 0.045;
  }
  if (pos >= fim) { pos = fim; sentido = -1; }
  if (pos <= 0) { pos = 0; sentido = 1; }
  c.scrollLeft = pos;
}, 16);
