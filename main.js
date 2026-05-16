// ── Estado da unidade ──
let unidadeAtual = 'metrico';

// Carregar histórico ao iniciar
carregarHistorico();

// ── Ripple nos botões ──
document.querySelectorAll('.btn-calcular, .btn-recalcular').forEach(btn => {
    btn.addEventListener('click', function (e) {
        const r = document.createElement('span');
        r.classList.add('ripple');
        const rect = btn.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        r.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX-rect.left-size/2}px;top:${e.clientY-rect.top-size/2}px`;
        btn.appendChild(r);
        setTimeout(() => r.remove(), 600);
    });
});

// ── Toggle de unidade ──
function setUnidade(u) {
    unidadeAtual = u;
    document.getElementById('btnMetrico').classList.toggle('active', u === 'metrico');
    document.getElementById('btnImperial').classList.toggle('active', u === 'imperial');
    document.getElementById('unidadePeso').textContent   = u === 'metrico' ? 'kg' : 'lb';
    document.getElementById('unidadeAltura').textContent = u === 'metrico' ? 'm'  : 'ft';
    document.getElementById('peso').placeholder   = u === 'metrico' ? '70'   : '154';
    document.getElementById('altura').placeholder = u === 'metrico' ? '1.75' : '5.9';
    limparDados();
}

// Máscara para altura métrica (x.xx)
document.getElementById('altura').addEventListener('input', function (e) {
    if (unidadeAtual !== 'metrico') return;
    let valor = e.target.value.replace(/\D/g, '');
    if (valor.length > 3) valor = valor.substring(0, 3);
    if (valor.length <= 1) {
        e.target.value = valor;
    } else if (valor.length === 2) {
        e.target.value = valor.charAt(0) + '.' + valor.charAt(1);
    } else if (valor.length === 3) {
        e.target.value = valor.charAt(0) + '.' + valor.charAt(1) + valor.charAt(2);
    }
});

// Calcular com Enter
document.getElementById('altura').addEventListener('keypress', function (e) {
    if (e.key === 'Enter') calcularIMC();
});
document.getElementById('peso').addEventListener('keypress', function (e) {
    if (e.key === 'Enter') calcularIMC();
});

// ── Contador animado do IMC ──
function animateCounter(el, target, duration = 700) {
    const start = performance.now();
    const from  = parseFloat(el.textContent) || 0;
    function step(now) {
        const progress = Math.min((now - start) / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 3); // ease-out cubic
        const val  = from + (target - from) * ease;
        el.textContent = val.toFixed(1);
        if (progress < 1) requestAnimationFrame(step);
        else el.textContent = target.toFixed(1);
    }
    requestAnimationFrame(step);
}

// ── Shimmer nas info boxes durante o cálculo ──
function showShimmer() {
    document.querySelectorAll('.info-value').forEach(el => el.classList.add('loading'));
}
function hideShimmer() {
    document.querySelectorAll('.info-value').forEach(el => el.classList.remove('loading'));
}

// ── Anima info boxes em cascata ──
function animateInfoBoxes() {
    document.querySelectorAll('.info-box').forEach(box => {
        box.classList.remove('animate-in');
        void box.offsetWidth; // reflow
        box.classList.add('animate-in');
    });
}

// ── Calcular IMC ──
function calcularIMC() {
    let peso   = parseFloat(document.getElementById('peso').value);
    let altura = parseFloat(document.getElementById('altura').value);
    const resultado = document.getElementById('resultado');

    if (isNaN(peso) || isNaN(altura) || peso <= 0 || altura <= 0) {
        resultado.className = 'result-panel empty';
        resultado.innerHTML = '<div class="result-placeholder">❌ Por favor, insira valores válidos</div>';
        // Shake nos inputs vazios
        ['peso','altura'].forEach(id => {
            const val = parseFloat(document.getElementById(id).value);
            if (!val || val <= 0) {
                const input = document.getElementById(id);
                input.classList.remove('shake');
                void input.offsetWidth;
                input.classList.add('shake');
                setTimeout(() => input.classList.remove('shake'), 500);
            }
        });
        resetInfoBoxes();
        return;
    }

    // Shimmer enquanto "processa"
    showShimmer();

    // Converter imperial → métrico
    let pesoKg  = peso;
    let alturaM = altura;
    if (unidadeAtual === 'imperial') {
        pesoKg  = peso * 0.453592;
        alturaM = altura * 0.3048;
    }

    const imcVal = pesoKg / (alturaM * alturaM);
    const imc    = imcVal.toFixed(1);
    const alturaFormatada = alturaM.toFixed(2);

    const { classificacao, emoji, cor, descricao } = getClassificacao(parseFloat(imc));

    // Painel resultado
    resultado.className = 'result-panel filled';
    resultado.innerHTML = `
        <div class="result-imc-value" id="imcCounter">0.0</div>
        <div class="result-classificacao">${classificacao}</div>
        <div class="result-dot" style="background:${cor}; box-shadow: 0 0 10px ${cor}88;"></div>
    `;

    // Contador animado
    animateCounter(document.getElementById('imcCounter'), parseFloat(imc));

    // Descrição
    document.getElementById('resultDescricao').textContent = descricao;

    // Escala
    atualizarEscala(parseFloat(imc));

    // Info boxes (com shimmer e depois cascata)
    setTimeout(() => {
        hideShimmer();

        const pesoIdealMin = (18.5 * alturaM * alturaM).toFixed(1);
        const pesoIdealMax = (24.9 * alturaM * alturaM).toFixed(1);
        const pesoIdealMid = ((18.5 + 24.9) / 2 * alturaM * alturaM).toFixed(1);
        const difIdeal     = (pesoKg - parseFloat(pesoIdealMid)).toFixed(1);
        const difSinal     = parseFloat(difIdeal) > 0 ? `+${difIdeal}` : difIdeal;
        const unPeso       = unidadeAtual === 'metrico' ? 'kg' : 'lb';

        document.getElementById('pesoIdeal').textContent     = `${pesoIdealMin} ${unPeso}`;
        document.getElementById('faixaSaudavel').textContent = `${pesoIdealMin} – ${pesoIdealMax} ${unPeso}`;
        document.getElementById('massa').textContent         = `${difSinal} ${unPeso}`;
        document.getElementById('classOms').textContent      = classificacao;

        animateInfoBoxes();
    }, 300);

    // Botões
    document.getElementById('btnCalcular').style.display = 'none';
    document.getElementById('btnLimpar').style.display   = 'flex';
    document.getElementById('escalaContainer').style.display = 'block';

    // Salvar no histórico
    salvarNoHistorico(pesoKg.toFixed(1), alturaFormatada, imc, classificacao, emoji);
}

function getClassificacao(imc) {
    if (imc < 18.5) return {
        classificacao: 'Abaixo do peso', emoji: '📉', cor: '#3b82f6',
        descricao: 'Seu peso está abaixo do ideal segundo a OMS. Considere consultar um nutricionista.'
    };
    if (imc < 25) return {
        classificacao: 'Peso normal', emoji: '✅', cor: '#4ade80',
        descricao: 'Seu peso está na faixa saudável segundo a OMS. Continue com hábitos equilibrados de alimentação e atividade física.'
    };
    if (imc < 30) return {
        classificacao: 'Sobrepeso', emoji: '⚠️', cor: '#facc15',
        descricao: 'Seu peso está acima do ideal. Hábitos saudáveis de alimentação e exercício podem ajudar.'
    };
    if (imc < 35) return {
        classificacao: 'Obesidade Grau I', emoji: '⛔', cor: '#f97316',
        descricao: 'Obesidade grau I detectada. Recomenda-se acompanhamento médico e mudanças no estilo de vida.'
    };
    if (imc < 40) return {
        classificacao: 'Obesidade Grau II', emoji: '⛔', cor: '#ef4444',
        descricao: 'Obesidade grau II. Procure orientação médica especializada para um plano de tratamento.'
    };
    return {
        classificacao: 'Obesidade Grau III', emoji: '🚨', cor: '#dc2626',
        descricao: 'Obesidade grau III (mórbida). É fundamental buscar acompanhamento médico urgente.'
    };
}

function atualizarEscala(imc) {
    const min = 14, max = 42;
    let pct = ((imc - min) / (max - min)) * 100;
    pct = Math.max(2, Math.min(98, pct));

    const indicator = document.getElementById('escalaIndicator');
    indicator.classList.remove('placed');
    void indicator.offsetWidth;
    indicator.style.left = pct + '%';
    indicator.classList.add('placed');

    document.getElementById('escalaImcValor').textContent = `IMC ${imc}`;
}

function resetInfoBoxes() {
    ['pesoIdeal','faixaSaudavel','massa','classOms'].forEach(id => {
        document.getElementById(id).textContent = '—';
    });
    document.getElementById('resultDescricao').textContent = '';
    document.getElementById('escalaContainer').style.display = 'none';
}

// ── Limpar ──
function limparDados() {
    document.getElementById('peso').value   = '';
    document.getElementById('altura').value = '';

    const resultado = document.getElementById('resultado');
    resultado.className = 'result-panel empty';
    resultado.innerHTML = '<div class="result-placeholder">Insira peso e altura para calcular</div>';

    resetInfoBoxes();

    document.getElementById('btnCalcular').style.display = 'flex';
    document.getElementById('btnLimpar').style.display   = 'none';
}

// ── Histórico ──
function salvarNoHistorico(peso, altura, imc, classificacao, emoji) {
    let historico = JSON.parse(localStorage.getItem('historicoIMC')) || [];

    const novoRegistro = {
        id: Date.now(),
        peso: parseFloat(peso),
        altura: parseFloat(altura),
        imc: parseFloat(imc),
        classificacao,
        emoji,
        data: new Date().toLocaleString('pt-BR')
    };

    historico.unshift(novoRegistro);
    if (historico.length > 50) historico = historico.slice(0, 50);

    localStorage.setItem('historicoIMC', JSON.stringify(historico));
    carregarHistorico(true); // true = animar primeiro item
}

function carregarHistorico(animateFirst = false) {
    const historico = JSON.parse(localStorage.getItem('historicoIMC')) || [];
    const historicoList = document.getElementById('historicoList');

    if (historico.length === 0) {
        historicoList.innerHTML = '<div class="historico-vazio">Nenhum cálculo realizado</div>';
        return;
    }

    historicoList.innerHTML = historico.map((item, i) => `
        <div class="historico-item${i === 0 && animateFirst ? ' new-item' : ''}" id="hist-${item.id}">
            <div class="historico-info">
                <div class="historico-imc">${item.emoji} ${item.imc}</div>
                <div class="historico-texto">${item.peso}kg · ${item.altura}m</div>
                <div class="historico-data">${item.data}</div>
            </div>
            <div class="historico-actions">
                <button class="btn-carregar" onclick="carregarRegistro(${item.id})">Carregar</button>
                <button class="btn-deletar" onclick="deletarRegistro(${item.id})">Deletar</button>
            </div>
        </div>
    `).join('');
}

function carregarRegistro(id) {
    const historico = JSON.parse(localStorage.getItem('historicoIMC')) || [];
    const registro  = historico.find(item => item.id === id);
    if (registro) {
        document.getElementById('peso').value   = registro.peso;
        document.getElementById('altura').value = registro.altura;
        calcularIMC();
        // Scroll suave até o topo do card
        document.querySelector('.card').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function deletarRegistro(id) {
    const el = document.getElementById(`hist-${id}`);
    if (el) {
        el.classList.add('removing');
        setTimeout(() => {
            let historico = JSON.parse(localStorage.getItem('historicoIMC')) || [];
            historico = historico.filter(item => item.id !== id);
            localStorage.setItem('historicoIMC', JSON.stringify(historico));
            carregarHistorico();
        }, 300);
    }
}

function limparHistorico() {
    if (confirm('Tem certeza que deseja limpar todo o histórico?')) {
        // Anima saída de todos os itens
        document.querySelectorAll('.historico-item').forEach((el, i) => {
            setTimeout(() => el.classList.add('removing'), i * 60);
        });
        setTimeout(() => {
            localStorage.removeItem('historicoIMC');
            carregarHistorico();
        }, document.querySelectorAll('.historico-item').length * 60 + 350);
    }
}