'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Calculator,
  Clock,
  MapPin,
  Download,
  BookOpen,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';

// --- DADOS DO MÓDULO 1: CALCULADORA DE IMPACTO COM REFERÊNCIAS ---
const SERVICOS_SUS = [
  {
    id: 'prep',
    nome: 'Acompanhamento PrEP (1 ano: consultas + exames + medicação)',
    custoPrivado: 4800,
    bastidor:
      'Compra centralizada federal, logística farmacêutica e monitoramento via SICLOM.',
    referencia:
      'Preços máximos ao consumidor (PMC) na lista CMED/ANVISA para Entricitabina + Tenofovir (~R$ 320/mês) + exames trimestrais de HIV, função renal e ISTs em laboratórios privados.',
    fonteUrl: 'https://www.gov.br/anvisa/pt-br/assuntos/medicamentos/cmed/precos',
    fonteLabel: 'CMED / ANVISA',
  },
  {
    id: 'vacinas',
    nome: 'Calendário vacinal completo de rotina (esquema adulto/infantil)',
    custoPrivado: 3200,
    bastidor:
      'Programa Nacional de Imunizações (PNI), rede de frio e vigilância de cobertura.',
    referencia:
      'Média de tabelas de clínicas privadas de vacinação (SBIm / mercado suplementar) para esquemas de Hepatite B, Tríplice Viral, Febre Amarela, HPV, Meningocócica e Influenza.',
    fonteUrl: 'https://www.gov.br/saude/pt-br/vacinacao',
    fonteLabel: 'PNI / Ministério da Saúde',
  },
  {
    id: 'prenatal',
    nome: 'Pré-natal completo de risco habitual + exames e ultrassons',
    custoPrivado: 6500,
    bastidor:
      'Linha de cuidado materno-infantil, estratificação de risco e vinculação hospitalar.',
    referencia:
      'Estimativa baseada na média de 7 a 9 consultas obstétricas particulares, painéis sorológicos trimestrais e 3 ultrassonografias obstétricas (parâmetros ANS / mercado privado).',
    fonteUrl: 'http://sigtap.datasus.gov.br/',
    fonteLabel: 'SIGTAP / DATASUS & ANS',
  },
  {
    id: 'cronicos',
    nome: 'Controle contínuo de Hipertensão/Diabetes (1 ano + insumos)',
    custoPrivado: 2900,
    bastidor:
      'Estratificação de risco na APS, Farmácia Básica e monitoramento de internações evitáveis.',
    referencia:
      'Custo anual médio de medicamentos contínuos (lista CMED/ANVISA), tiras reagentes/glicosímetro no varejo farmacêutico e acompanhamento ambulatorial periódico.',
    fonteUrl: 'https://www.gov.br/saude/pt-br/composicao/sectics/farmacia-popular',
    fonteLabel: 'CMED / Farmácia Básica',
  },
  {
    id: 'samu',
    nome: 'Atendimento pré-hospitalar de urgência com suporte avançado (SAMU 192)',
    custoPrivado: 2400,
    bastidor:
      'Regulação médica 24h, georreferenciamento de ambulâncias e grade de referência hospitalar.',
    referencia:
      'Tabela média de remoção privada em UTI móvel / suporte avançado de vida (SAV) com equipe médica e estabilização inicial em capitais brasileiras.',
    fonteUrl: 'http://sigtap.datasus.gov.br/',
    fonteLabel: 'SIGTAP / Rede de Urgência',
  },
];

// --- DADOS DO MÓDULO 2: RAIO-X DO COTIDIANO ---
const COTIDIANO_ITEMS = [
  {
    id: 'agua',
    hora: '07:15',
    titulo: 'Café e água da torneira',
    tag: 'VIGIAGUA & FLUORETAÇÃO',
    clinico: 'Tratar infecções intestinais ou cáries depois que elas aparecem.',
    sanitarista:
      'Monitoramento contínuo da potabilidade da água distribuída na cidade e controle da fluoretação para prevenir doenças antes mesmo de você sair de casa.',
  },
  {
    id: 'transporte',
    hora: '08:30',
    titulo: 'Deslocamento e trânsito',
    tag: 'EPIDEMIOLOGIA & MOBILIDADE',
    clinico: 'Atender vítimas de sinistros de trânsito na emergência hospitalar.',
    sanitarista:
      'Mapear pontos críticos de atropelamento, cruzar dados de mortalidade por faixa etária e subsidiar políticas de redução de velocidade e transporte seguro.',
  },
  {
    id: 'almoco',
    hora: '12:40',
    titulo: 'Almoço fora ou delivery',
    tag: 'VIGILÂNCIA SANITÁRIA',
    clinico: 'Medicar intoxicação alimentar aguda.',
    sanitarista:
      'Fiscalização sanitária de cozinhas industriais, controle de cadeia de frio, rotulagem nutricional e rastreamento de surtos alimentares no território.',
  },
  {
    id: 'territorio',
    hora: '15:20',
    titulo: 'Acesso no território e equidade',
    tag: 'GESTÃO & DETERMINAÇÃO SOCIAL',
    clinico: 'Atender quem consegue chegar até o consultório.',
    sanitarista:
      'Cruzar Censo IBGE com dados do e-SUS para descobrir quais populações (quilombolas, negras, trans, periféricas) estão invisíveis nas filas e redesenhar o acesso.',
  },
  {
    id: 'vacina',
    hora: '17:50',
    titulo: 'Vacina, PrEP ou remédio contínuo',
    tag: 'INTELIGÊNCIA LOGÍSTICA',
    clinico: 'Prescrever o imunizante ou medicamento no atendimento.',
    sanitarista:
      'Calcular demanda epidemiológica, garantir compra pública, rede de refrigeração e distribuição territorial para o insumo estar na unidade certa na hora certa.',
  },
];

// --- DADOS DO MÓDULO 3: DECIFRADOR DE TERRITÓRIO ---
const CENARIOS = [
  {
    pergunta:
      'Cenário 01: Uma UBS registra alta taxa de faltas no pré-natal e aumento de sífilis congênita em um bairro periférico. Qual é a conduta sanitarista?',
    opcoes: [
      {
        texto: 'Imprimir mais cartazes educativos e colocar na recepção do posto.',
        correta: false,
        feedback:
          'Insuficiente. Informação sem alteração de barreira de acesso não muda indicador epidemiológico.',
      },
      {
        texto:
          'Cruzar CEP das gestantes com linhas de ônibus, horário de trabalho e raça/cor para abrir turno estendido e busca ativa territorial.',
        correta: true,
        feedback:
          'Exato! O olhar sanitarista identifica que o problema não é "desinteresse", mas barreira geográfica, econômica e racial de acesso.',
      },
    ],
  },
  {
    pergunta:
      'Cenário 02: Jovens negros e LGBTQIAPN+ quase não aparecem nos registros de prevenção combinada (PrEP/PEP) de uma região. Como agir?',
    opcoes: [
      {
        texto:
          'Levar testagem rápida, informação direta e acolhimento desburocratizado para espaços de cultura e circulação da juventude no território.',
        correta: true,
        feedback:
          'Perfeito. É a lógica de ações como o "Qual Teu Corre?": levar a política pública onde a vida acontece e medir o engajamento em tempo real.',
      },
      {
        texto: 'Aguardar a demanda espontânea aumentar durante as campanhas anuais de dezembro.',
        correta: false,
        feedback:
          'Passivo. Esperar demanda espontânea reproduz desigualdades históricas de acesso ao cuidado.',
      },
    ],
  },
  {
    pergunta:
      'Cenário 03: Um projeto de lei ameaça cortar recursos de vigilância e atenção básica sob o argumento de "eficiência". O que subsidia a defesa do SUS?',
    opcoes: [
      {
        texto: 'Apenas relatos emocionais sobre a importância dos profissionais.',
        correta: false,
        feedback:
          'Importante, mas insuficiente no debate orçamentário e legislativo.',
      },
      {
        texto:
          'Extrair séries históricas do DATASUS, projetar impacto na internação hospitalar evitável e entregar nota técnica com dados abertos.',
        correta: true,
        feedback:
          'Isso é inteligência em Saúde Coletiva: transformar dados públicos em evidência técnica para decisão política.',
      },
    ],
  },
];

export default function SanitaristaPage() {
  // Módulo 1: Calculadora
  const [selectedServicos, setSelectedServicos] = useState<string[]>(['vacinas', 'prep']);
  const [mostrarMetodologia, setMostrarMetodologia] = useState(false);

  // Módulo 2: Raio-X do Cotidiano
  const [selectedDayIds, setSelectedDayIds] = useState<string[]>(['agua', 'territorio']);
  const [activeDayId, setActiveDayId] = useState<string>('agua');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Módulo 3: Decifrador de Território
  const [cenarioIdx, setCenarioIdx] = useState(0);
  const [respostaSelecionada, setRespostaSelecionada] = useState<number | null>(null);
  const [acertos, setAcertos] = useState(0);

  const toggleServico = (id: string) => {
    setSelectedServicos((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const totalPrivado = SERVICOS_SUS.filter((s) =>
    selectedServicos.includes(s.id)
  ).reduce((acc, item) => acc + item.custoPrivado, 0);

  const toggleDayItem = (id: string) => {
    setActiveDayId(id);
    setSelectedDayIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const activeDayObj =
    COTIDIANO_ITEMS.find((item) => item.id === activeDayId) || COTIDIANO_ITEMS[0];

  const gerarCardCompartilhavel = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = 1080;
    canvas.height = 1350;

    // Fundo escuro alinhado ao tema cyber
    ctx.fillStyle = '#07070a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Moldura neon verde/rosa
    ctx.strokeStyle = '#00ff66';
    ctx.lineWidth = 6;
    ctx.strokeRect(48, 48, canvas.width - 96, canvas.height - 96);

    ctx.fillStyle = '#00f0ff';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('RAIO-X DA SAÚDE COLETIVA • SUS', 90, 130);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 180px sans-serif';
    ctx.fillText(`${selectedDayIds.length}/5`, 90, 340);

    ctx.fillStyle = '#e5e7eb';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('momentos do meu dia em', 90, 440);
    ctx.fillText('que o SUS me protegeu —', 90, 510);
    ctx.fillStyle = '#00ff66';
    ctx.fillText('sem eu precisar pisar', 90, 580);
    ctx.fillText('em um hospital.', 90, 650);

    ctx.font = '32px monospace';
    let yPos = 760;
    COTIDIANO_ITEMS.forEach((item) => {
      const marcado = selectedDayIds.includes(item.id);
      ctx.fillStyle = marcado ? '#00ff66' : '#6b7280';
      ctx.fillText(`${marcado ? '[✓]' : '[ ]'} ${item.titulo}`, 90, yPos);
      yPos += 62;
    });

    ctx.fillStyle = '#111118';
    ctx.fillRect(90, 1110, canvas.width - 180, 130);
    ctx.strokeStyle = '#ff007f';
    ctx.lineWidth = 3;
    ctx.strokeRect(90, 1110, canvas.width - 180, 130);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('Médicos cuidam de pessoas.', 120, 1165);
    ctx.fillStyle = '#00f0ff';
    ctx.font = '26px monospace';
    ctx.fillText(
      'Sanitaristas cuidam de populações. • artemisiavulgaris.vercel.app',
      120,
      1210
    );

    const link = document.createElement('a');
    link.download = 'meu-raio-x-sus.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleResponderCenario = (index: number) => {
    if (respostaSelecionada !== null) return;
    setRespostaSelecionada(index);
    if (CENARIOS[cenarioIdx].opcoes[index].correta) {
      setAcertos((prev) => prev + 1);
    }
  };

  const proximoCenario = () => {
    setRespostaSelecionada(null);
    setCenarioIdx((prev) => (prev + 1) % CENARIOS.length);
  };

  return (
    <main className="min-h-screen bg-cyber-dark text-cyber-white font-sans p-4 md:p-8 selection:bg-cyber-pink selection:text-black">
      <div className="max-w-6xl mx-auto border border-cyber-pink/25 bg-black/85 p-6 md:p-10 rounded-xl shadow-[0_0_25px_rgba(255,0,127,0.1)]">
        
        {/* Barra Superior */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-800 pb-4 mb-10 text-xs font-mono">
          <Link
            href="/"
            prefetch={false}
            className="text-cyber-blue hover:underline flex items-center gap-1.5 font-semibold"
          >
            <ArrowLeft size={14} /> Voltar ao Portfólio Executivo
          </Link>
          <span className="text-gray-400 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-cyber-green"></span>
            LABORATÓRIO INTERATIVO • SAÚDE COLETIVA & SUS
          </span>
        </header>

        {/* HERO */}
        <header className="mb-14">
          <div className="inline-flex items-center gap-2 bg-cyber-green/10 border border-cyber-green/40 text-cyber-green px-3 py-1 text-xs font-mono mb-4 rounded">
            AFINAL, O QUE FAZ UM(A) SANITARISTA?
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight mb-4">
            A clínica cuida de um paciente por vez. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyber-green via-cyber-blue to-cyber-pink">
              A Saúde Coletiva cuida de cidades inteiras.
            </span>
          </h1>
          <p className="text-gray-300 text-sm md:text-base max-w-3xl leading-relaxed">
            Quando o SUS funciona antes mesmo de você ficar doente — na água tratada,
            na vacina disponível no posto, no mapeamento de desigualdades territoriais e no
            planejamento do orçamento público — existe inteligência sanitarista operando nos bastidores.
          </p>
        </header>

        {/* =========================================================
            MÓDULO 1 (PRIMEIRA OPÇÃO): CALCULADORA "QUANTO CUSTA NÃO TER SUS?"
        ========================================================= */}
        <section className="mb-16 border border-cyber-green/40 bg-zinc-950/80 p-6 md:p-8 rounded-xl">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-2">
            <div>
              <span className="font-mono text-xs text-cyber-green flex items-center gap-1.5 font-bold">
                <Calculator size={14} /> 01. ECONOMIA POLÍTICA & DIREITO À SAÚDE
              </span>
              <h2 className="text-xl md:text-2xl font-bold text-cyber-white mt-1">
                Quanto Custa Não Ter SUS?
              </h2>
            </div>
            <button
              onClick={() => setMostrarMetodologia(!mostrarMetodologia)}
              className="font-mono text-xs border border-cyber-blue/50 text-cyber-blue hover:bg-cyber-blue/10 px-3 py-2 rounded flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <BookOpen size={13} />
              {mostrarMetodologia ? 'Ocultar Metodologia ↑' : 'Ver Fontes & Metodologia ↓'}
            </button>
          </div>

          <p className="text-xs md:text-sm text-gray-300 mb-6">
            Selecione cuidados reais abaixo para visualizar o custo estimado no mercado privado,
            a fonte oficial de referência e a gestão pública necessária para garanti-los.
          </p>

          {mostrarMetodologia && (
            <div className="mb-8 p-4 rounded-lg bg-black/90 border border-cyber-blue/40 text-xs text-gray-300 space-y-2 leading-relaxed">
              <p className="font-mono text-cyber-blue uppercase font-bold">
                Nota Metodológica & Bases de Referência
              </p>
              <p>
                Os valores estimados refletem custos médios praticados no setor privado/suplementar
                brasileiro para desembolso direto (out-of-pocket), levantados a partir de:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-gray-400">
                <li>
                  <strong className="text-white">CMED / ANVISA:</strong> Câmara de Regulação do
                  Mercado de Medicamentos (Preço Máximo ao Consumidor - PMC).
                </li>
                <li>
                  <strong className="text-white">PNI / Ministério da Saúde & SBIm:</strong>{' '}
                  Calendário Nacional de Vacinação comparado às tabelas de clínicas privadas.
                </li>
                <li>
                  <strong className="text-white">SIGTAP / DATASUS & ANS:</strong> Sistema de
                  Gerenciamento da Tabela de Procedimentos do SUS e parâmetros de referência da
                  saúde suplementar.
                </li>
              </ul>
            </div>
          )}

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-3">
              {SERVICOS_SUS.map((servico) => {
                const checked = selectedServicos.includes(servico.id);
                return (
                  <div
                    key={servico.id}
                    onClick={() => toggleServico(servico.id)}
                    className={`p-4 rounded-lg border cursor-pointer transition-all ${
                      checked
                        ? 'border-cyber-green bg-cyber-green/10'
                        : 'border-gray-800 bg-black/70 hover:border-gray-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <p className="font-semibold text-xs md:text-sm text-cyber-white">
                          {checked ? '☑' : '☐'} {servico.nome}
                        </p>
                        <p className="text-xs text-gray-300">
                          <strong className="text-cyber-green">Bastidor sanitarista:</strong>{' '}
                          {servico.bastidor}
                        </p>
                        <div className="text-[11px] font-mono text-gray-400 border-t border-gray-800 pt-1.5 flex flex-wrap items-center justify-between gap-2">
                          <span>
                            <strong className="text-gray-200">Ref.:</strong> {servico.referencia}
                          </span>
                          <a
                            href={servico.fonteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-cyber-blue hover:underline inline-flex items-center gap-1 shrink-0"
                          >
                            {servico.fonteLabel} <ExternalLink size={11} />
                          </a>
                        </div>
                      </div>
                      <span className="font-mono text-xs text-cyber-green font-bold shrink-0">
                        ~R$ {servico.custoPrivado.toLocaleString('pt-BR')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Card Resumo Financeiro */}
            <div className="bg-black/90 border border-gray-800 rounded-lg p-6 flex flex-col justify-between">
              <div>
                <p className="font-mono text-[11px] uppercase text-gray-400 mb-2">
                  Custo estimado fora do SUS
                </p>
                <p className="text-3xl md:text-4xl font-extrabold text-cyber-green font-mono mb-4">
                  R$ {totalPrivado.toLocaleString('pt-BR')}
                </p>
                <p className="text-xs text-gray-300 leading-relaxed mb-4">
                  No SUS, o acesso é universal no ponto de entrega porque há planejamento epidemiológico,
                  escala de compra pública e inteligência territorial.
                </p>
                <p className="text-[11px] font-mono text-gray-500 mb-6">
                  Fontes: CMED/ANVISA, PNI/MS, SIGTAP/DATASUS e ANS.
                </p>
              </div>

              <div className="border-t border-gray-800 pt-4">
                <p className="text-xs text-gray-400 mb-3">
                  Quer estruturar painéis de dados e monitoramento de políticas públicas no seu mandato ou instituição?
                </p>
                <a
                  href="https://wa.me/5551999361997"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-center bg-cyber-pink hover:bg-cyber-pink/90 text-black font-bold font-mono text-xs uppercase tracking-wider py-3 rounded transition-all"
                >
                  Falar com Artemísia Burgos
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            MÓDULO 2: RAIO-X DO COTIDIANO
        ========================================================= */}
        <section className="mb-16 border border-cyber-blue/40 bg-zinc-950/80 p-6 md:p-8 rounded-xl">
          <div className="flex flex-wrap justify-between items-end gap-4 mb-6">
            <div>
              <span className="font-mono text-xs text-cyber-blue flex items-center gap-1.5 font-bold">
                <Clock size={14} /> 02. SIMULADOR INTERATIVO
              </span>
              <h2 className="text-xl md:text-2xl font-bold text-cyber-white mt-1">
                O SUS Além do Postinho: Raio-X do Seu Dia
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                Clique nos momentos abaixo para comparar o olhar assistencial com a atuação sanitarista.
              </p>
            </div>
            <div className="font-mono text-xs bg-black border border-gray-800 px-3 py-1.5 rounded">
              Explorados: <strong className="text-cyber-blue">{selectedDayIds.length}/5</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
            {COTIDIANO_ITEMS.map((item) => {
              const isActive = item.id === activeDayId;
              const isVisited = selectedDayIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => toggleDayItem(item.id)}
                  className={`text-left p-3.5 rounded-lg border transition-all cursor-pointer ${
                    isActive
                      ? 'border-cyber-blue bg-cyber-blue/10'
                      : isVisited
                      ? 'border-gray-700 bg-black/80'
                      : 'border-gray-800 bg-black/50 hover:border-gray-700'
                  }`}
                >
                  <div className="flex justify-between items-center font-mono text-[11px] text-gray-400 mb-1">
                    <span>{item.hora}</span>
                    {isVisited && <CheckCircle2 size={13} className="text-cyber-green" />}
                  </div>
                  <div className="font-semibold text-xs text-cyber-white">
                    {item.titulo}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="bg-black/90 border border-gray-800 rounded-lg p-5 mb-6">
            <span className="inline-block font-mono text-[11px] bg-cyber-blue/10 text-cyber-blue border border-cyber-blue/30 px-2.5 py-0.5 rounded mb-4 font-semibold">
              {activeDayObj.tag}
            </span>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="border-l-2 border-gray-700 pl-4">
                <p className="font-mono text-[11px] uppercase text-gray-400 mb-1">
                  Quando o problema já aconteceu (Assistência)
                </p>
                <p className="text-gray-300 text-xs md:text-sm leading-relaxed">
                  {activeDayObj.clinico}
                </p>
              </div>
              <div className="border-l-2 border-cyber-green pl-4">
                <p className="font-mono text-[11px] uppercase text-cyber-green mb-1">
                  Antes de virar doença (Inteligência Sanitarista)
                </p>
                <p className="text-cyber-white text-xs md:text-sm leading-relaxed">
                  {activeDayObj.sanitarista}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-gray-800">
            <p className="text-xs text-gray-400">
              Gere um card em alta resolução pronto para postar nos Stories ou grupos de WhatsApp.
            </p>
            <button
              onClick={gerarCardCompartilhavel}
              className="bg-cyber-blue hover:bg-cyber-blue/90 text-black font-bold font-mono text-xs px-4 py-2.5 rounded flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Download size={14} /> Baixar Card para Compartilhar (.PNG)
            </button>
            <canvas ref={canvasRef} className="hidden" />
          </div>
        </section>

        {/* =========================================================
            MÓDULO 3: DECIFRADOR DE TERRITÓRIO
        ========================================================= */}
        <section className="mb-10 border border-cyber-pink/40 bg-zinc-950/80 p-6 md:p-8 rounded-xl">
          <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
            <div>
              <span className="font-mono text-xs text-cyber-pink flex items-center gap-1.5 font-bold">
                <MapPin size={14} /> 03. DESAFIO DE GESTÃO & DADOS
              </span>
              <h2 className="text-xl md:text-2xl font-bold text-cyber-white mt-1">
                Decifrador de Território
              </h2>
            </div>
            <span className="font-mono text-xs bg-black border border-gray-800 px-3 py-1.5 rounded">
              Decisões estratégicas: <strong className="text-cyber-pink">{acertos}</strong>
            </span>
          </div>

          <div className="bg-black/90 border border-gray-800 rounded-lg p-5">
            <p className="text-sm md:text-base font-medium text-cyber-white mb-5">
              {CENARIOS[cenarioIdx].pergunta}
            </p>

            <div className="space-y-3">
              {CENARIOS[cenarioIdx].opcoes.map((opcao, idx) => {
                const isSelected = respostaSelecionada === idx;
                let btnStyle = 'border-gray-800 bg-zinc-950/80 hover:border-gray-600';
                if (respostaSelecionada !== null) {
                  if (opcao.correta) {
                    btnStyle = 'border-cyber-green bg-cyber-green/10';
                  } else if (isSelected) {
                    btnStyle = 'border-red-500 bg-red-950/30';
                  }
                }

                return (
                  <button
                    key={idx}
                    onClick={() => handleResponderCenario(idx)}
                    className={`w-full text-left p-4 rounded-lg border transition-all cursor-pointer ${btnStyle}`}
                  >
                    <p className="text-xs md:text-sm text-gray-200">{opcao.texto}</p>
                    {respostaSelecionada !== null && (isSelected || opcao.correta) && (
                      <p
                        className={`text-xs mt-2 font-mono ${
                          opcao.correta ? 'text-cyber-green' : 'text-red-400'
                        }`}
                      >
                        {opcao.feedback}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>

            {respostaSelecionada !== null && (
              <div className="mt-5 flex justify-end">
                <button
                  onClick={proximoCenario}
                  className="font-mono text-xs bg-cyber-pink text-black font-bold px-4 py-2 rounded flex items-center gap-1.5 hover:bg-cyber-pink/90 cursor-pointer"
                >
                  Próximo Cenário <ArrowRight size={14} />
                </button>
              </div>
            )}
          </div>
        </section>

        {/* FOOTER */}
        <footer className="mt-10 pt-6 border-t border-gray-800 text-xs font-mono text-gray-500 flex flex-col sm:flex-row justify-between items-center gap-3">
          <p>Artemísia de Medeiros Burgos • Sanitarista, Dados & Comunicação</p>
          <Link href="/" prefetch={false} className="text-cyber-blue hover:underline">
            ← Voltar à Página Inicial
          </Link>
        </footer>
      </div>
    </main>
  );
}