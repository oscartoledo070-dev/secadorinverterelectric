window.addEventListener('load', setup);

let graficoUmidade, graficoEficiencia;
let simUmidadeEntrada = 18.2;
let simUmidadeSaida = 13.5;

// Configurações Globais
let offsetEntrada = 0.0;
let offsetSaida = 0.0;
let limiteAlarmeSaida = 14.0;
let monitoramentoAtivo = true;
let historicoLeituras = [];

function setup() {
    const ctxUmidade = document.getElementById('graficoUmidade').getContext('2d');
    const ctxEficiencia = document.getElementById('graficoEficiencia').getContext('2d');

    graficoUmidade = new Chart(ctxUmidade, {
        type: 'line',
        data: { labels: [], datasets: [
            { label: 'Entrada (%)', data: [], borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,0.1)', fill: true, tension: 0.4 },
            { label: 'Saída (%)', data: [], borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.1)', fill: true, tension: 0.4 }
        ]},
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
    });

    graficoEficiencia = new Chart(ctxEficiencia, {
        type: 'bar',
        data: { labels: [], datasets: [{ label: 'Retirada (%)', data: [], backgroundColor: '#6366f1' }] },
        options: { responsive: true, maintainAspectRatio: false }
    });

    setInterval(simularProcesso, 3000);
}

function toggleMonitoramento() {
    monitoramentoAtivo = !monitoramentoAtivo;
    const btn = document.getElementById('btn-toggle-monitor');
    document.getElementById('monitor-text').innerText = monitoramentoAtivo ? "PARAR" : "INICIAR";
    document.getElementById('monitor-icon').innerText = monitoramentoAtivo ? "⏸" : "▶";
    btn.classList.toggle('bg-emerald-600');
    btn.classList.toggle('bg-orange-600');
}

function simularProcesso() {
    if (!monitoramentoAtivo) return;

    simUmidadeEntrada += (Math.random() - 0.5) * 0.2;
    simUmidadeSaida += (Math.random() - 0.5) * 0.4;

    let valorEntrada = simUmidadeEntrada + offsetEntrada;
    let valorSaida = simUmidadeSaida + offsetSaida;
    let eficiencia = valorEntrada - valorSaida;
    const agora = new Date();
    const horaText = agora.toLocaleTimeString('pt-BR');

    // Lógica de Alarme Visual
    const isAlerta = valorSaida > limiteAlarmeSaida;
    document.getElementById('alarme-status').classList.toggle('hidden', !isAlerta);
    document.getElementById('card-saida').classList.toggle('bg-red-50', isAlerta);

    // Displays
    document.getElementById('status-umidade-atual').innerText = valorEntrada.toFixed(1) + '%';
    document.getElementById('status-umidade-saida').innerText = valorSaida.toFixed(1) + '%';
    document.getElementById('status-eficiencia').innerText = eficiencia.toFixed(1) + '%';

    // Salvar no histórico (guarda o objeto Date para filtragem precisa)
    historicoLeituras.push({
        time: agora,
        hora: horaText,
        entrada: valorEntrada.toFixed(1),
        saida: valorSaida.toFixed(1),
        isAlerta: isAlerta
    });

    // Manter apenas as últimas 1000 leituras na memória para não travar o navegador
    if (historicoLeituras.length > 1000) historicoLeituras.shift();

    atualizarTabelaInterface();
    updateChart(graficoUmidade, horaText, [valorEntrada, valorSaida]);
    updateChart(graficoEficiencia, horaText, [eficiencia]);
}

function atualizarTabelaInterface() {
    const corpo = document.getElementById('tabela-corpo-historico');
    corpo.innerHTML = "";
    [...historicoLeituras].reverse().slice(0, 10).forEach(item => {
        corpo.innerHTML += `
            <tr class="${item.isAlerta ? 'row-alarme' : ''} border-b text-xs">
                <td class="p-3 font-mono text-gray-500">${item.hora}</td>
                <td class="p-3 font-bold">${item.entrada}%</td>
                <td class="p-3 font-bold ${item.isAlerta ? 'text-red-700' : ''}">${item.saida}%</td>
                <td class="p-3"><span class="px-2 py-0.5 rounded-full font-black ${item.isAlerta ? 'bg-red-600 text-white' : 'bg-emerald-100 text-emerald-700'}">${item.isAlerta ? 'ALTA' : 'OK'}</span></td>
            </tr>
        `;
    });
}

function updateChart(chart, label, dataArray) {
    chart.data.labels.push(label);
    dataArray.forEach((val, i) => chart.data.datasets[i].data.push(val));
    if (chart.data.labels.length > 15) {
        chart.data.labels.shift();
        chart.data.datasets.forEach(d => d.data.shift());
    }
    chart.update('none');
}

function showSection(section) {
    document.getElementById('section-painel').classList.add('hidden');
    document.getElementById('section-calibragem').classList.add('hidden');
    document.getElementById('btn-painel').classList.remove('active');
    document.getElementById('btn-calibragem').classList.remove('active');
    document.getElementById('section-' + section).classList.remove('hidden');
    document.getElementById('btn-' + section).classList.add('active');
}

function salvarCalibragem() {
    offsetEntrada = parseFloat(document.getElementById('offset-entrada').value) || 0;
    offsetSaida = parseFloat(document.getElementById('offset-saida').value) || 0;
    limiteAlarmeSaida = parseFloat(document.getElementById('limite-alarme').value) || 14.0;
    alert("Parâmetros V1.2 salvos com sucesso!");
    showSection('painel');
}

// GERAÇÃO DE PDF COM INTERVALO SELECIONADO PELO CLIENTE
function gerarRelatorioPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const segIntervalo = parseInt(document.getElementById('pdf-intervalo').value);

    // Filtragem por intervalo de tempo
    let filtrados = [];
    if (historicoLeituras.length > 0) {
        filtrados.push(historicoLeituras[0]); // Pega o primeiro
        let lastTime = historicoLeituras[0].time.getTime();

        for (let i = 1; i < historicoLeituras.length; i++) {
            let currentTime = historicoLeituras[i].time.getTime();
            if (currentTime - lastTime >= segIntervalo * 1000) {
                filtrados.push(historicoLeituras[i]);
                lastTime = currentTime;
            }
        }
    }

    // Design do Relatório Inverter Electric
    doc.setFillColor(17, 24, 39);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.text("INVERTER ELECTRIC", 15, 25);
    doc.setFontSize(10);
    doc.text(`SISTEMA DE MONITORAMENTO INDUSTRIAL V1.2 - ENG. OSCAR GAMARRA`, 15, 33);

    doc.setTextColor(40, 40, 40);
    doc.text(`Intervalo de Amostragem: a cada ${segIntervalo} segundos`, 15, 50);
    doc.text(`Total de registros: ${filtrados.length}`, 15, 55);

    // Tabela
    doc.setFillColor(240, 240, 240);
    doc.rect(15, 65, 180, 8, 'F');
    doc.text("DATA/HORA", 20, 70);
    doc.text("ENTRADA (%)", 70, 70);
    doc.text("SAÍDA (%)", 120, 70);
    doc.text("ALERTA", 170, 70);

    let y = 80;
    filtrados.forEach(i => {
        if (y > 275) { doc.addPage(); y = 20; }
        doc.text(i.hora, 20, y);
        doc.text(i.entrada + "%", 70, y);
        doc.text(i.saida + "%", 120, y);
        doc.text(i.isAlerta ? "SIM" : "NÃO", 170, y);
        y += 7;
    });

    doc.save(`Relatorio_InverterElectric_${segIntervalo}s.pdf`);
}