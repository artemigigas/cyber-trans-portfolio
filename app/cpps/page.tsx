'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Menu,
  X,
  Play,
  Pause,
  MonitorPlay,
  Home,
  Plus,
  ChevronLeft,
  ChevronRight,
  Search,
  Camera,
  Sparkles,
  Film,
  Users,
  FileText
} from 'lucide-react';

interface PhotoItem {
  title: string;
  date: string;
  description: string;
  credits: string;
  motif?: string;
  imageUrl?: string;
}

interface Policy {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  color: string;
  accent: string;
  pattern: 'ankara' | 'cartography' | 'grid' | 'prism';
  directive: string;
  summary: string;
  highlights: string[];
  photos: PhotoItem[];
}

interface RoomObject {
  policyIndex: number;
  policy: Policy;
  center: THREE.Vector3;
  group: THREE.Group;
  floorMesh: THREE.Mesh;
  light: THREE.PointLight;
}

interface VisitorAgent {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  head?: THREE.Mesh;
  mode: 'walk' | 'observe' | 'work';
  roomIndex: number;
  nextRoomIndex: number;
  progress: number;
  speed: number;
  phase: number;
  basePos: THREE.Vector3;
  baseRotY: number;
  roleTitle: string;
  policy: Policy;
}

interface VehicleAgent {
  group: THREE.Group;
  axis: 'x' | 'z';
  dir: 1 | -1;
  speed: number;
  limit: number;
}

interface SceneObjectsState {
  scene: THREE.Scene | null;
  camera: THREE.OrthographicCamera | null;
  controls: OrbitControls | null;
  roomObjects: RoomObject[];
  artworkMeshes: THREE.Mesh[];
  bannerMeshes: THREE.Mesh[];
  walkwayStrips: THREE.Mesh[];
  visitorHitMeshes: THREE.Object3D[];
  screenPlane: THREE.Mesh | null;
  desiredTarget: THREE.Vector3;
  desiredCameraPos: THREE.Vector3;
  desiredZoom: number;
  isTransitioning: boolean;
  addFrameToRoom: ((policyIdx: number, policyObj: Policy, photoObj: PhotoItem, slotIdx: number) => void) | null;
}

const DEFAULT_VIDEO_PATH = '/cpps/video-central.mp4';

const INITIAL_POLICIES: Policy[] = [
  {
    id: 'pop-negra',
    number: '01',
    title: 'Saúde da População Negra',
    shortTitle: 'População Negra',
    color: '#d97706',
    accent: '#fbbf24',
    pattern: 'ankara',
    directive: 'Enfrentamento ao racismo institucional, cuidado integral às doenças prevalentes e valorização dos saberes de matriz africana.',
    summary: 'Fortalecimento da Política Municipal de Saúde Integral da População Negra com monitoramento do quesito raça/cor, qualificação da linha de cuidado da doença falciforme e articulação com territórios de matriz africana.',
    highlights: [
      'Qualificação do preenchimento do quesito raça/cor no e-SUS PEC',
      'Rodas de diálogo e educação permanente contra o racismo institucional',
      'Articulação intersetorial com lideranças e casas de matriz africana'
    ],
    photos: [
      {
        title: 'Roda de Cuidado e Saberes de Terreiro',
        date: 'Porto Alegre • RS',
        description: 'Ação integrada entre equipes de Atenção Primária e lideranças de matriz africana promovendo acolhimento e prevenção.',
        credits: 'Acervo CPPS / SMS Porto Alegre',
        motif: 'sunburst',
        imageUrl: '/cpps/fotos/pop-negra/pop-negra-1.jpg'
      },
      {
        title: 'Equidade Racial na Atenção Primária',
        date: 'Porto Alegre • RS',
        description: 'Qualificação do quesito raça/cor e monitoramento de indicadores de saúde materna e infantil na rede municipal.',
        credits: 'Equipe Técnica CPPS',
        motif: 'river',
        imageUrl: '/cpps/fotos/pop-negra/pop-negra-2.jpg'
      }
    ]
  },
  {
    id: 'pop-rua',
    number: '02',
    title: 'Saúde da População em Situação de Rua',
    shortTitle: 'Consultório na Rua',
    color: '#0284c7',
    accent: '#38bdf8',
    pattern: 'cartography',
    directive: 'Acesso sem barreiras através das equipes de Consultório na Rua (eCR), redução de danos e articulação intersetorial.',
    summary: 'Ampliação do cuidado itinerante nos territórios urbanos com as equipes de Consultório na Rua, garantindo atendimento clínico, imunização, testagem rápida e vinculação contínua às Unidades de Saúde.',
    highlights: [
      'Busca ativa e cuidado integral in loco pelas equipes de Consultório na Rua',
      'Ações de redução de danos, saúde bucal e rastreamento de tuberculose',
      'Integração com a rede de Assistência Social (FASC) e direitos humanos'
    ],
    photos: [
      {
        title: 'Itinerário do Consultório na Rua',
        date: 'Porto Alegre • RS',
        description: 'Atendimento multiprofissional in loco, testagem rápida, vacinação e vinculação à rede de cuidados.',
        credits: 'Equipes eCR / DAPS POA',
        motif: 'river',
        imageUrl: '/cpps/fotos/pop-rua/pop-rua-1.jpg'
      },
      {
        title: 'Acolhimento e Redução de Danos',
        date: 'Porto Alegre • RS',
        description: 'Escuta qualificada e garantia de direitos sociais e sanitários para pessoas em situação de rua.',
        credits: 'Acervo CPPS POA',
        motif: 'sunburst',
        imageUrl: '/cpps/fotos/pop-rua/pop-rua-2.jpg'
      }
    ]
  },
  {
    id: 'saude-homem',
    number: '03',
    title: 'Saúde do Homem',
    shortTitle: 'Saúde do Homem',
    color: '#2563eb',
    accent: '#60a5fa',
    pattern: 'grid',
    directive: 'Ampliação do acesso aos serviços de saúde, pré-natal do parceiro, prevenção de agravos crônicos e paternidade ativa.',
    summary: 'Estratégias de acolhimento para superar barreiras culturais de acesso dos homens à Atenção Primária, com destaque para o Pré-Natal do Parceiro, rastreamento cardiovascular e paternidade cuidadora.',
    highlights: [
      'Implementação do Guia do Pré-Natal do Parceiro nas Unidades de Saúde',
      'Ações territoriais voltadas a trabalhadores urbanos e prevenção de agravos',
      'Promoção da paternidade ativa e redução de causas externas'
    ],
    photos: [
      {
        title: 'Pré-Natal do Parceiro nas Unidades de Saúde',
        date: 'Porto Alegre • RS',
        description: 'Incentivo à participação ativa dos homens no acompanhamento gestacional e autocuidado.',
        credits: 'Acervo CPPS / SMS POA',
        motif: 'sunburst',
        imageUrl: '/cpps/fotos/saude-homem/saude-homem-1.jpg'
      },
      {
        title: 'Promoção da Saúde e Autocuidado Masculino',
        date: 'Porto Alegre • RS',
        description: 'Busca ativa e educação em saúde voltada aos trabalhadores urbanos em todo o município.',
        credits: 'APS Porto Alegre',
        motif: 'circles',
        imageUrl: '/cpps/fotos/saude-homem/saude-homem-2.jpg'
      }
    ]
  },
  {
    id: 'saude-lgbt',
    number: '04',
    title: 'Saúde da População LGBTQIAPN+',
    shortTitle: 'Saúde LGBTQIAPN+',
    color: '#9333ea',
    accent: '#e879f9',
    pattern: 'prism',
    directive: 'Respeito ao nome social, acolhimento livre de discriminação e cuidado integral nos ambulatórios e unidades básicas.',
    summary: 'Consolidação da rede de cuidado integral à população LGBTQIAPN+ em Porto Alegre, assegurando o uso efetivo do nome social, qualificação das equipes de APS e articulação com o Ambulatório Trans.',
    highlights: [
      'Capacitação das equipes sobre uso do nome social e acolhimento sem estigma',
      'Ampliação do acesso à prevenção combinada e saúde sexual integral',
      'Articulação entre Atenção Primária e atenção especializada transdisciplinar'
    ],
    photos: [
      {
        title: 'Acolhimento Integral e Respeito à Diversidade',
        date: 'Porto Alegre • RS',
        description: 'Formação permanente das equipes de saúde para atendimento humanizado da população LGBTQIAPN+.',
        credits: 'Acervo CPPS / SMS POA',
        motif: 'prism',
        imageUrl: '/cpps/fotos/lgbt/saude-lgbt-1.jpg'
      },
      {
        title: 'Visibilidade e Cuidado na Rede Municipal',
        date: 'Porto Alegre • RS',
        description: 'Prevenção combinada, orientação em saúde e promoção de cidadania no SUS.',
        credits: 'Equipe CPPS POA',
        motif: 'sunburst',
        imageUrl: '/cpps/fotos/lgbt/saude-lgbt-2.jpg'
      }
    ]
  },
  {
    id: 'saude-ppl',
    number: '05',
    title: 'Saúde da População Privada de Liberdade (PPL)',
    shortTitle: 'Saúde PPL / PNAISP',
    color: '#475569',
    accent: '#94a3b8',
    pattern: 'grid',
    directive: 'Garantia do direito constitucional à saúde no sistema prisional por meio das equipes de Atenção Primária Prisional.',
    summary: 'Execução da PNAISP com equipes de Atenção Primária Prisional atuando no rastreamento de agravos transmissíveis, saúde mental e vinculação dos egressos às Unidades de Saúde dos territórios.',
    highlights: [
      'Rastreamento sistemático de tuberculose, HIV, sífilis e hepatites virais',
      'Atendimento clínico, odontológico e em saúde mental nas unidades prisionais',
      'Fluxo de saída segura e continuidade do cuidado na rede municipal'
    ],
    photos: [
      {
        title: 'Atenção Primária nas Unidades Prisionais',
        date: 'Porto Alegre • RS',
        description: 'Rastreamento de tuberculose, saúde mental e acompanhamento clínico contínuo.',
        credits: 'Equipes PNAISP / SMS POA',
        motif: 'circles',
        imageUrl: '/cpps/fotos/ppl/saude-ppl-1.jpg'
      },
      {
        title: 'Articulação de Rede e Saída Segura',
        date: 'Porto Alegre • RS',
        description: 'Continuidade do cuidado na transição para as Unidades de Saúde de referência do município.',
        credits: 'Acervo CPPS POA',
        motif: 'river',
        imageUrl: '/cpps/fotos/ppl/saude-ppl-2.jpg'
      }
    ]
  },
  {
    id: 'saude-indigena',
    number: '06',
    title: 'Saúde Indígena',
    shortTitle: 'Saúde Indígena',
    color: '#b45309',
    accent: '#f59e0b',
    pattern: 'ankara',
    directive: 'Atenção diferenciada respeitando a interculturalidade, medicinas tradicionais e povos indígenas de Porto Alegre.',
    summary: 'Atuação conjunta entre equipes de referência da Atenção Primária e lideranças Kaingang, Guarani e Charrua em Porto Alegre, integrando práticas tradicionais e cuidado longitudinal nos territórios.',
    highlights: [
      'Atenção diferenciada respeitando cosmologias e medicinas tradicionais',
      'Acompanhamento materno-infantil, vacinação e segurança alimentar nas aldeias',
      'Diálogo permanente com caciques, pajés e controle social indígena'
    ],
    photos: [
      {
        title: 'Cuidado Intercultural junto aos Povos Indígenas',
        date: 'Porto Alegre • RS',
        description: 'Diálogo entre equipes multiprofissionais e lideranças espirituais indígenas.',
        credits: 'Acervo CPPS / SMS POA',
        motif: 'sunburst',
        imageUrl: '/cpps/fotos/indigena/saude-indigena-1.jpg'
      },
      {
        title: 'Soberania Alimentar e Plantas Medicinais',
        date: 'Porto Alegre • RS',
        description: 'Valorização das hortas tradicionais e cuidado materno-infantil nas comunidades.',
        credits: 'Equipe Saúde Indígena POA',
        motif: 'river',
        imageUrl: '/cpps/fotos/indigena/saude-indigena-2.jpg'
      }
    ]
  },
  {
    id: 'dants',
    number: '07',
    title: 'DANTS e Promoção da Saúde',
    shortTitle: 'DANTS',
    color: '#0d9488',
    accent: '#2dd4bf',
    pattern: 'cartography',
    directive: 'Prevenção e controle das Doenças e Agravos Não Transmissíveis, estímulo à atividade física e ambientes saudáveis.',
    summary: 'Qualificação das linhas de cuidado de hipertensão e diabetes na Atenção Primária aliada à expansão das práticas corporais, grupos de caminhada e Academias da Saúde nos territórios.',
    highlights: [
      'Estratificação de risco e acompanhamento longitudinal de hipertensos e diabéticos',
      'Grupos de atividade física e práticas corporais nas Unidades e Academias da Saúde',
      'Ações intersetoriais de promoção de ambientes urbanos ativos e saudáveis'
    ],
    photos: [
      {
        title: 'Grupos de Caminhada e Práticas Corporais',
        date: 'Porto Alegre • RS',
        description: 'Promoção da saúde cardiovascular e convivência comunitária na rede municipal.',
        credits: 'Academias da Saúde / SMS POA',
        motif: 'river',
        imageUrl: '/cpps/fotos/dants/dants-1.jpg'
      },
      {
        title: 'Monitoramento e Cuidado às Condições Crônicas',
        date: 'Porto Alegre • RS',
        description: 'Linha de cuidado integrada para hipertensão e diabetes na Atenção Primária.',
        credits: 'Acervo CPPS POA',
        motif: 'circles',
        imageUrl: '/cpps/fotos/dants/dants-2.jpg'
      }
    ]
  },
  {
    id: 'saude-mulher',
    number: '08',
    title: 'Saúde da Mulher',
    shortTitle: 'Saúde da Mulher',
    color: '#db2777',
    accent: '#f472b6',
    pattern: 'ankara',
    directive: 'Atenção integral em todas as fases da vida, planejamento reprodutivo, pré-natal qualificado e prevenção do câncer.',
    summary: 'Fortalecimento da linha de cuidado materno-infantil e dos direitos sexuais e reprodutivos, ampliando o acesso ao pré-natal de risco habitual, inserção de DIU na APS e rastreamento oncológico.',
    highlights: [
      'Ampliação da oferta de planejamento reprodutivo e inserção de DIU nas US',
      'Qualificação do pré-natal, vinculação à maternidade e rodas de gestantes',
      'Busca ativa para rastreamento precoce do câncer de mama e colo uterino'
    ],
    photos: [
      {
        title: 'Rodas de Gestantes e Vínculo Materno',
        date: 'Porto Alegre • RS',
        description: 'Preparação para o parto humanizado, aleitamento materno e fortalecimento da rede de apoio.',
        credits: 'Acervo CPPS / SMS POA',
        motif: 'sunburst',
        imageUrl: '/cpps/fotos/mulher/saude-mulher-1.jpg'
      },
      {
        title: 'Prevenção e Diagnóstico Precoce',
        date: 'Porto Alegre • RS',
        description: 'Acesso ampliado ao rastreamento do câncer de mama e colo do útero nas unidades de saúde.',
        credits: 'APS Porto Alegre',
        motif: 'circles',
        imageUrl: '/cpps/fotos/mulher/saude-mulher-2.jpg'
      }
    ]
  },
  {
    id: 'saude-pcd',
    number: '09',
    title: 'Saúde da Pessoa com Deficiência (PCD)',
    shortTitle: 'Saúde PCD',
    color: '#0369a1',
    accent: '#38bdf8',
    pattern: 'prism',
    directive: 'Acessibilidade comunicacional e arquitetônica, reabilitação e inclusão social plena nos serviços de saúde.',
    summary: 'Articulação da Rede de Cuidados à Pessoa com Deficiência em Porto Alegre, promovendo acessibilidade nas Unidades de Saúde, qualificação em Libras e integração com serviços de reabilitação.',
    highlights: [
      'Formação de trabalhadores em Libras e acessibilidade comunicacional',
      'Fluxos integrados entre Atenção Primária e Centros Especializados em Reabilitação',
      'Acompanhamento domiciliar e dispensação de órteses, próteses e meios auxiliares'
    ],
    photos: [
      {
        title: 'Acolhimento Acessível e Comunicação Inclusiva',
        date: 'Porto Alegre • RS',
        description: 'Capacitação de equipes em Libras e fluxos prioritários na Atenção Primária.',
        credits: 'Acervo CPPS / SMS POA',
        motif: 'prism',
        imageUrl: '/cpps/fotos/pcd/saude-pcd-1.jpg'
      },
      {
        title: 'Cuidado Domiciliar e Tecnologia Assistiva',
        date: 'Porto Alegre • RS',
        description: 'Articulação entre Unidades de Saúde e serviços especializados de reabilitação.',
        credits: 'Equipe CPPS POA',
        motif: 'circles',
        imageUrl: '/cpps/fotos/pcd/saude-pcd-2.jpg'
      }
    ]
  },
  {
    id: 'saude-imigrantes',
    number: '10',
    title: 'Saúde dos Imigrantes, Refugiados e Apátridas',
    shortTitle: 'Imigrantes e Refugiados',
    color: '#059669',
    accent: '#34d399',
    pattern: 'cartography',
    directive: 'Garantia de acesso universal ao SUS independente de situação documental, com mediação cultural e linguística.',
    summary: 'Garantia do princípio da universalidade do SUS para populações migrantes e refugiadas, com produção de materiais multilíngues, sensibilização das recepções e mutirões territoriais de saúde.',
    highlights: [
      'Acolhimento garantido sem exigência de documentação migratória prévia',
      'Materiais informativos em espanhol, crioulo haitiano, francês e inglês',
      'Mutirões de vacinação e vinculação em parceria com organizações de migrantes'
    ],
    photos: [
      {
        title: 'Cartilhas Multilíngues e Acolhimento Sem Fronteiras',
        date: 'Porto Alegre • RS',
        description: 'Materiais em espanhol, crioulo haitiano, francês e inglês facilitando o acesso às Unidades de Saúde.',
        credits: 'Acervo CPPS / SMS POA',
        motif: 'river',
        imageUrl: '/cpps/fotos/imigrante/saude-imigrantes-1.jpg'
      },
      {
        title: 'Mutirão de Vacinação e Cidadania',
        date: 'Porto Alegre • RS',
        description: 'Integração entre saúde, assistência social e associações de migrantes em Porto Alegre.',
        credits: 'APS Porto Alegre',
        motif: 'sunburst',
        imageUrl: '/cpps/fotos/imigrante/saude-imigrantes-2.jpg'
      }
    ]
  },
  {
    id: 'pessoa-idosa',
    number: '11',
    title: 'Saúde da Pessoa Idosa',
    shortTitle: 'Pessoa Idosa',
    color: '#ca8a04',
    accent: '#facc15',
    pattern: 'ankara',
    directive: 'Envelhecimento ativo e saudável, avaliação multidimensional da pessoa idosa e suporte às ILPIs.',
    summary: 'Promoção da autonomia e funcionalidade da pessoa idosa por meio da Caderneta de Saúde da Pessoa Idosa, grupos comunitários de memória ativa e apoio matricial às Instituições de Longa Permanência.',
    highlights: [
      'Avaliação multidimensional e identificação de vulnerabilidade clínico-funcional',
      'Acompanhamento matricial das equipes de APS junto às ILPIs do município',
      'Grupos de convivência, prevenção de quedas e estímulo cognitivo'
    ],
    photos: [
      {
        title: 'Grupos de Convivência e Memória Ativa',
        date: 'Porto Alegre • RS',
        description: 'Atividades de estímulo cognitivo, prevenção de quedas e fortalecimento de vínculos comunitários.',
        credits: 'Acervo CPPS / SMS POA',
        motif: 'sunburst',
        imageUrl: '/cpps/fotos/idoso/pessoa-idosa-1.jpg'
      },
      {
        title: 'Cuidado Integral nas Instituições de Longa Permanência',
        date: 'Porto Alegre • RS',
        description: 'Acompanhamento matricial das equipes de Atenção Primária junto às ILPIs.',
        credits: 'Equipe CPPS POA',
        motif: 'circles',
        imageUrl: '/cpps/fotos/idoso/pessoa-idosa-2.jpg'
      }
    ]
  },
  {
    id: 'saude-crianca',
    number: '12',
    title: 'Saúde da Criança',
    shortTitle: 'Saúde da Criança',
    color: '#ea580c',
    accent: '#fb923c',
    pattern: 'prism',
    directive: 'Puericultura, incentivo ao aleitamento materno, cobertura vacinal e desenvolvimento integral na primeira infância.',
    summary: 'Cuidado integral na primeira infância com foco na puericultura multiprofissional, vigilância do desenvolvimento infantil, atualização do calendário vacinal e apoio às redes de aleitamento materno.',
    highlights: [
      'Acompanhamento longitudinal do crescimento e marcos do desenvolvimento',
      'Busca ativa vacinal e integração com a rede de proteção da primeira infância',
      'Ações territoriais de incentivo ao aleitamento materno exclusivo'
    ],
    photos: [
      {
        title: 'Acompanhamento do Crescimento e Desenvolvimento',
        date: 'Porto Alegre • RS',
        description: 'Consultas compartilhadas de puericultura e orientação lúdica às famílias.',
        credits: 'Acervo CPPS / SMS POA',
        motif: 'sunburst',
        imageUrl: '/cpps/fotos/crianca/saude-crianca-1.jpg'
      },
      {
        title: 'Apoio ao Aleitamento Materno na Rede',
        date: 'Porto Alegre • RS',
        description: 'Mobilização comunitária pelo aleitamento materno exclusivo até os seis meses.',
        credits: 'APS Porto Alegre',
        motif: 'circles',
        imageUrl: '/cpps/fotos/crianca/saude-crianca-2.jpg'
      }
    ]
  },
  {
    id: 'adolescente-jovem',
    number: '13',
    title: 'Saúde do Adolescente e Jovem',
    shortTitle: 'Adolescente e Jovem',
    color: '#4f46e5',
    accent: '#818cf8',
    pattern: 'prism',
    directive: 'Protagonismo juvenil, saúde sexual e reprodutiva, prevenção às violências e articulação com as escolas públicas.',
    summary: 'Aproximação entre Unidades de Saúde e juventudes através do Programa Saúde na Escola (PSE), garantindo escuta sigilosa, educação em saúde sexual e reprodutiva e prevenção às violências.',
    highlights: [
      'Oficinas participativas nas escolas públicas via Programa Saúde na Escola',
      'Acolhimento qualificado com garantia de sigilo e autonomia nas US',
      'Promoção da saúde mental juvenil e projetos de vida nos territórios'
    ],
    photos: [
      {
        title: 'Diálogos na Escola: Saúde e Projeto de Vida',
        date: 'Porto Alegre • RS',
        description: 'Oficinas participativas conduzidas pelas equipes de saúde dentro do Programa Saúde na Escola.',
        credits: 'PSE / CPPS Porto Alegre',
        motif: 'prism',
        imageUrl: '/cpps/fotos/adolescente-jovem-1.jpg'
      },
      {
        title: 'Acolhimento Jovem nas Unidades Básicas',
        date: 'Porto Alegre • RS',
        description: 'Escuta sigilosa e sem julgamentos para adolescentes na Atenção Primária.',
        credits: 'Acervo CPPS POA',
        motif: 'sunburst',
        imageUrl: '/cpps/fotos/adolescente-jovem-2.jpg'
      }
    ]
  },
  {
    id: 'saude-mental',
    number: '14',
    title: 'Saúde Mental na Atenção Primária (RAPS)',
    shortTitle: 'Saúde Mental / RAPS',
    color: '#0891b2',
    accent: '#22d3ee',
    pattern: 'cartography',
    directive: 'Cuidado em liberdade, apoio matricial entre CAPS e Unidades de Saúde, e grupos terapêuticos comunitários.',
    summary: 'Fortalecimento da Rede de Atenção Psicossocial (RAPS) com base no cuidado em liberdade, consolidando o apoio matricial entre CAPS, e-Multi e Unidades de Saúde e fomentando grupos comunitários.',
    highlights: [
      'Matriciamento regular entre CAPS, equipes e-Multi e Atenção Primária',
      'Rodas de terapia comunitária e grupos de escuta nos territórios',
      'Fomento a iniciativas de economia solidária e protagonismo dos usuários'
    ],
    photos: [
      {
        title: 'Terapia Comunitária e Rodas de Escuta',
        date: 'Porto Alegre • RS',
        description: 'Espaços coletivos de acolhimento ao sofrimento psíquico e fortalecimento de redes solidárias.',
        credits: 'Acervo CPPS / RAPS POA',
        motif: 'river',
        imageUrl: '/cpps/fotos/saude-mental-1.jpg'
      },
      {
        title: 'Cuidado em Liberdade e Economia Solidária',
        date: 'Porto Alegre • RS',
        description: 'Oficinas de arte, geração de renda e protagonismo dos usuários da RAPS.',
        credits: 'SMS Porto Alegre',
        motif: 'circles',
        imageUrl: '/cpps/fotos/saude-mental-2.jpg'
      }
    ]
  },
  {
    id: 'pics',
    number: '15',
    title: 'Práticas Integrativas e Complementares (PICS)',
    shortTitle: 'PICS',
    color: '#16a34a',
    accent: '#4ade80',
    pattern: 'ankara',
    directive: 'Fitoterapia, auriculoterapia, meditação, yoga e hortas comunitárias ampliando os recursos terapêuticos do SUS.',
    summary: 'Expansão das Práticas Integrativas e Complementares no SUS Porto Alegre, qualificando profissionais em auriculoterapia, fitoterapia e práticas corporais e fomentando hortos medicinais comunitários.',
    highlights: [
      'Oferta de auriculoterapia, acupuntura e práticas mente-corpo nas US',
      'Implantação de hortos medicinais e educação popular em fitoterapia',
      'Cuidado integrativo voltado tanto aos usuários quanto aos trabalhadores do SUS'
    ],
    photos: [
      {
        title: 'Horto Medicinal Comunitário e Fitoterapia',
        date: 'Porto Alegre • RS',
        description: 'Cultivo compartilhado de plantas medicinais e educação popular em saúde.',
        credits: 'Acervo CPPS / SMS POA',
        motif: 'sunburst',
        imageUrl: '/cpps/fotos/pics/pics-1.jpg'
      },
      {
        title: 'Auriculoterapia e Cuidado Integral',
        date: 'Porto Alegre • RS',
        description: 'Oferta de práticas integrativas para usuários e trabalhadores da Atenção Primária.',
        credits: 'Rede PICS POA',
        motif: 'circles',
        imageUrl: '/cpps/fotos/pics/pics-2.jpg'
      }
    ]
  },
  {
    id: 'alimentacao-nutricao',
    number: '16',
    title: 'Amamentação, Alimentação e Nutrição',
    shortTitle: 'Alimentação e Nutrição',
    color: '#65a30d',
    accent: '#a3e635',
    pattern: 'cartography',
    directive: 'Promoção da alimentação adequada e saudável, vigilância nutricional e combate à insegurança alimentar.',
    summary: 'Implementação da Política Nacional de Alimentação e Nutrição com foco na vigilância alimentar e nutricional (SISVAN), promoção do Guia Alimentar para a População Brasileira e apoio ao aleitamento.',
    highlights: [
      'Vigilância alimentar e nutricional em todos os ciclos de vida na APS',
      'Oficinas culinárias e valorização de alimentos in natura e regionais',
      'Articulação territorial de combate à insegurança alimentar e nutricional'
    ],
    photos: [
      {
        title: 'Oficinas Culinárias e Aproveitamento Integral',
        date: 'Porto Alegre • RS',
        description: 'Educação alimentar e nutricional valorizando alimentos in natura e regionais.',
        credits: 'Acervo CPPS / e-Multi POA',
        motif: 'sunburst',
        imageUrl: '/cpps/fotos/nutricao/alimentacao-nutricao-1.jpg'
      },
      {
        title: 'Vigilância Alimentar e Nutricional na Rede',
        date: 'Porto Alegre • RS',
        description: 'Acompanhamento nutricional desde a gestação até a pessoa idosa em todo o município.',
        credits: 'SMS Porto Alegre',
        motif: 'river',
        imageUrl: '/cpps/fotos/nutricao/alimentacao-nutricao-2.jpg'
      }
    ]
  },
  {
    id: 'controle-tabaco',
    number: '17',
    title: 'Controle do Tabagismo e Prevenção às Violências',
    shortTitle: 'Tabagismo e Cultura de Paz',
    color: '#e11d48',
    accent: '#fb7185',
    pattern: 'grid',
    directive: 'Grupos de apoio para cessação do tabagismo, vigilância de violências e promoção da cultura de paz.',
    summary: 'Oferta descentralizada de grupos de cessação do tabagismo na Atenção Primária integrada à vigilância epidemiológica das violências e articulação da rede de proteção e cultura de paz.',
    highlights: [
      'Grupos terapêuticos e tratamento gratuito para cessação do tabagismo nas US',
      'Qualificação da notificação e fluxo de cuidado às pessoas em situação de violência',
      'Ações territoriais de promoção da cultura de paz e convivência comunitária'
    ],
    photos: [
      {
        title: 'Grupos de Apoio para Parar de Fumar',
        date: 'Porto Alegre • RS',
        description: 'Abordagem cognitivo-comportamental e acompanhamento multiprofissional gratuito pelo SUS.',
        credits: 'Acervo CPPS / SMS POA',
        motif: 'circles',
        imageUrl: '/cpps/fotos/controle-tabaco-1.jpg'
      },
      {
        title: 'Rede de Cuidado e Cultura de Paz',
        date: 'Porto Alegre • RS',
        description: 'Articulação intersetorial para prevenção de violências e proteção integral.',
        credits: 'SMS Porto Alegre',
        motif: 'prism',
        imageUrl: '/cpps/fotos/controle-tabaco-2.jpg'
      }
    ]
  }
];

const GRID_SLOTS: [number, number][] = [
  [-2, -1.5], [-1, -1.5], [0, -1.5], [1, -1.5], [2, -1.5],
  [2, -0.5], [2, 0.5], [1.5, 1.5], [0.5, 1.5],
  [-0.5, 1.5], [-1.5, 1.5], [-2, 0.5], [-2, -0.5],
  [-1, -0.5], [1, -0.5], [1, 0.5], [-1, 0.5]
];

const SKIN_TONES = ['#4a2e1b', '#6b4226', '#8d5524', '#c68642', '#e0ac69', '#f1c27d'];
const HAIR_COLORS = ['#18120e', '#2c1e16', '#4a3222', '#7c2d12', '#d6d3d1'];
const TECHNICAL_ROLES = [
  'Referência Técnica • CPPS',
  'Articuladora de Rede • DAPS',
  'Sanitarista • Gestão em Saúde',
  'Equipe Multiprofissional • SUS POA',
  'Apoio Matricial • Atenção Primária'
];

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 10
): number {
  const words = text.split(' ');
  let line = '';
  let y = startY;
  let linesCount = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line + words[i] + ' ';
    if (ctx.measureText(testLine).width > maxWidth && line !== '') {
      ctx.fillText(line.trim(), x, y);
      line = words[i] + ' ';
      y += lineHeight;
      linesCount++;
      if (linesCount >= maxLines) return y;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, y);
    y += lineHeight;
  }
  return y;
}

function createPolicyBannerTexture(policy: Policy): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  // Fundo escuro quente estilo painel museográfico
  ctx.fillStyle = '#1b1410';
  ctx.fillRect(0, 0, 512, 768);

  // Cabeçalho colorido da política
  ctx.fillStyle = policy.color;
  ctx.fillRect(0, 0, 512, 132);

  // Moldura interna sutil
  ctx.strokeStyle = 'rgba(247, 239, 228, 0.25)';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 484, 740);

  // Tag superior e número
  ctx.fillStyle = '#18110c';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`POLÍTICA ${policy.number} • CPPS / SMS POA`, 32, 42);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px Georgia, serif';
  wrapCanvasText(ctx, policy.shortTitle, 32, 82, 448, 30, 2);

  // Seção: Síntese da Atuação
  ctx.fillStyle = policy.accent;
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('SÍNTESE DA ATUAÇÃO NA REDE', 32, 172);

  ctx.fillStyle = '#f5ede0';
  ctx.font = '19px sans-serif';
  let cursorY = wrapCanvasText(ctx, policy.summary, 32, 204, 448, 27, 7);

  // Linha divisória
  cursorY += 14;
  ctx.strokeStyle = policy.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(32, cursorY);
  ctx.lineTo(480, cursorY);
  ctx.stroke();

  // Seção: Principais Entregas / Frentes
  cursorY += 34;
  ctx.fillStyle = policy.accent;
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('PRINCIPAIS FRENTES REALIZADAS', 32, cursorY);
  cursorY += 30;

  policy.highlights.forEach((item) => {
    ctx.fillStyle = policy.accent;
    ctx.beginPath();
    ctx.arc(40, cursorY - 6, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e7dac8';
    ctx.font = '17px sans-serif';
    cursorY = wrapCanvasText(ctx, item, 56, cursorY, 424, 24, 3);
    cursorY += 10;
  });

  // Rodapé do banner
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fillRect(16, 704, 480, 48);
  ctx.fillStyle = policy.accent;
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('Clique no painel para ler o resumo ampliado →', 32, 734);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorTexture(policy: Policy): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#efe5d4';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(120, 90, 60, 0.035)' : 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  ctx.save();
  ctx.strokeStyle = policy.color;
  ctx.lineWidth = 18;
  ctx.strokeRect(24, 24, 464, 464);

  ctx.strokeStyle = policy.accent;
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  ctx.strokeRect(46, 46, 420, 420);
  ctx.restore();

  ctx.save();
  ctx.translate(256, 256);
  ctx.strokeStyle = policy.color;
  ctx.fillStyle = policy.color;
  ctx.globalAlpha = 0.14;

  if (policy.pattern === 'ankara') {
    for (let r = 40; r <= 160; r += 40) {
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let a = 0; a < 12; a++) {
      ctx.rotate(Math.PI / 6);
      ctx.fillRect(-6, 55, 12, 95);
    }
  } else if (policy.pattern === 'cartography') {
    ctx.lineWidth = 4;
    for (let i = -140; i <= 140; i += 35) {
      ctx.beginPath();
      ctx.moveTo(-160, i);
      ctx.bezierCurveTo(-50, i - 30, 50, i + 30, 160, i);
      ctx.stroke();
    }
  } else if (policy.pattern === 'prism') {
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(130, -45);
      ctx.lineTo(130, 45);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.lineWidth = 3;
    for (let x = -140; x <= 140; x += 35) {
      ctx.beginPath();
      ctx.moveTo(x, -140);
      ctx.lineTo(x, 140);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-140, x);
      ctx.lineTo(140, x);
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.save();
  ctx.fillStyle = policy.color;
  ctx.globalAlpha = 0.24;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(policy.number, 455, 448);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRoomSignTexture(policy: Policy): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#241b15';
  ctx.fillRect(0, 0, 768, 160);

  ctx.fillStyle = policy.color;
  ctx.fillRect(0, 0, 118, 160);

  ctx.strokeStyle = 'rgba(247, 239, 228, 0.28)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 762, 154);

  ctx.fillStyle = '#1c140e';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(policy.number, 59, 82);

  ctx.fillStyle = '#f7efe4';
  ctx.textAlign = 'left';
  ctx.font = 'bold 30px sans-serif';

  const words = policy.title.split(' ');
  let line1 = '';
  let line2 = '';
  for (const w of words) {
    if ((line1 + w).length <= 27) {
      line1 += (line1 ? ' ' : '') + w;
    } else {
      line2 += (line2 ? ' ' : '') + w;
    }
  }

  if (line2) {
    ctx.fillText(line1, 142, 58);
    ctx.fillStyle = policy.accent;
    ctx.font = '600 25px sans-serif';
    ctx.fillText(line2, 142, 106);
  } else {
    ctx.fillText(line1, 142, 82);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMonitorScreenTexture(policy: Policy, seed: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 160);

  ctx.fillStyle = policy.color;
  ctx.fillRect(0, 0, 256, 22);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText(`SMS POA • ${policy.number} ${policy.shortTitle.slice(0, 16)}`, 8, 14);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 22, 52, 138);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i === seed % 5 ? policy.accent : '#475569';
    ctx.fillRect(8, 32 + i * 20, 36, 8);
  }

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(62, 30, 86, 48);
  ctx.fillRect(156, 30, 90, 48);

  const barColors = [policy.accent, '#38bdf8', '#34d399', '#fbbf24'];
  for (let b = 0; b < 4; b++) {
    const h = 14 + ((seed * 7 + b * 11) % 24);
    ctx.fillStyle = barColors[b];
    ctx.fillRect(70 + b * 18, 72 - h, 11, h);
  }

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(62, 86, 184, 64);
  for (let r = 0; r < 4; r++) {
    ctx.fillStyle = r % 2 === 0 ? '#334155' : '#263345';
    ctx.fillRect(68, 92 + r * 13, 172, 9);
    ctx.fillStyle = policy.accent;
    ctx.fillRect(70, 94 + r * 13, 28 + ((r * 17 + seed) % 45), 5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function generateArtworkDataURL(policy: Policy, photo: Partial<PhotoItem>, index: number): string {
  if (typeof document === 'undefined') return '';

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 480;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 640, 480);
  grad.addColorStop(0, '#231a14');
  grad.addColorStop(0.55, policy.color);
  grad.addColorStop(1, '#1a1410');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 480);

  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = policy.accent;
  ctx.strokeStyle = '#fff8ee';
  ctx.lineWidth = 3;

  if (photo.motif === 'sunburst' || index === 0) {
    ctx.beginPath();
    ctx.arc(320, 215, 110, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 16; i++) {
      const ang = (i * Math.PI) / 8;
      ctx.beginPath();
      ctx.moveTo(320 + Math.cos(ang) * 125, 215 + Math.sin(ang) * 125);
      ctx.lineTo(320 + Math.cos(ang) * 185, 215 + Math.sin(ang) * 185);
      ctx.stroke();
    }
  } else if (photo.motif === 'river' || index === 1) {
    for (let y = 110; y <= 310; y += 34) {
      ctx.beginPath();
      ctx.moveTo(40, y);
      ctx.bezierCurveTo(200, y - 45, 440, y + 45, 600, y);
      ctx.stroke();
    }
  } else {
    for (let r = 45; r <= 165; r += 40) {
      ctx.beginPath();
      ctx.arc(320, 210, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.fillStyle = 'rgba(20, 15, 12, 0.78)';
  ctx.fillRect(0, 336, 640, 144);

  ctx.strokeStyle = 'rgba(255, 244, 228, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 600, 440);

  ctx.fillStyle = policy.accent;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`CPPS • ${policy.shortTitle.toUpperCase()}`, 42, 378);

  ctx.fillStyle = '#fdf8f0';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText((photo.title || 'Registro CPPS').slice(0, 40), 42, 414);

  ctx.fillStyle = '#d6c5b3';
  ctx.font = '15px sans-serif';
  ctx.fillText('SMS Porto Alegre • Rede Municipal', 42, 442);

  return canvas.toDataURL('image/jpeg', 0.9);
}

function buildOfficeWorkstation(policy: Policy, seed: number): THREE.Group {
  const station = new THREE.Group();

  const deskWoodMat = new THREE.MeshStandardMaterial({ color: '#c89d6c', roughness: 0.65 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.45, metalness: 0.6 });
  const plasticDarkMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.5 });
  const chairFabricMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
  const policyMat = new THREE.MeshStandardMaterial({ color: policy.color, roughness: 0.5 });

  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.06, 0.78), deskWoodMat);
  deskTop.position.set(0, 0.74, 0);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  station.add(deskTop);

  [
    [-0.75, -0.32],
    [0.75, -0.32],
    [-0.75, 0.32],
    [0.75, 0.32]
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.05), metalMat);
    leg.position.set(lx, 0.36, lz);
    leg.castShadow = true;
    station.add(leg);
  });

  const modestyPanel = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.36, 0.03), deskWoodMat);
  modestyPanel.position.set(0, 0.53, -0.3);
  station.add(modestyPanel);

  const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.18), plasticDarkMat);
  standBase.position.set(-0.08, 0.78, -0.16);
  station.add(standBase);

  const standNeck = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.04), plasticDarkMat);
  standNeck.position.set(-0.08, 0.87, -0.19);
  station.add(standNeck);

  const monitorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.04), plasticDarkMat);
  monitorHousing.position.set(-0.08, 1.08, -0.17);
  monitorHousing.castShadow = true;
  station.add(monitorHousing);

  const screenTex = createMonitorScreenTexture(policy, seed);
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.63, 0.37),
    new THREE.MeshBasicMaterial({ map: screenTex })
  );
  screenMesh.position.set(-0.08, 1.08, -0.148);
  station.add(screenMesh);

  const pcTower = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.36), plasticDarkMat);
  pcTower.position.set(0.62, 0.95, -0.12);
  pcTower.castShadow = true;
  station.add(pcTower);

  const pcLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.12, 0.01),
    new THREE.MeshBasicMaterial({ color: policy.accent })
  );
  pcLed.position.set(0.62, 1.02, 0.062);
  station.add(pcLed);

  const keyboard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.018, 0.14), plasticDarkMat);
  keyboard.position.set(-0.08, 0.78, 0.08);
  station.add(keyboard);

  const mouseObj = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.1), plasticDarkMat);
  mouseObj.position.set(0.24, 0.78, 0.09);
  station.add(mouseObj);

  const folder1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.035, 0.32), policyMat);
  folder1.position.set(-0.58, 0.79, 0.06);
  folder1.rotation.y = 0.12;
  station.add(folder1);

  const folder2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.03, 0.31),
    new THREE.MeshStandardMaterial({ color: '#f5efe6', roughness: 0.8 })
  );
  folder2.position.set(-0.58, 0.822, 0.06);
  folder2.rotation.y = -0.08;
  station.add(folder2);

  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.095, 12), policyMat);
  mug.position.set(0.38, 0.818, -0.05);
  station.add(mug);

  const chairGroup = new THREE.Group();
  chairGroup.position.set(-0.05, 0, 0.48);

  const chairBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.04, 12), metalMat);
  chairBase.position.y = 0.03;
  chairGroup.add(chairBase);

  const chairPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.38, 8), metalMat);
  chairPiston.position.y = 0.22;
  chairGroup.add(chairPiston);

  const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.44), chairFabricMat);
  seatCushion.position.y = 0.44;
  seatCushion.castShadow = true;
  chairGroup.add(seatCushion);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.48, 0.06), chairFabricMat);
  backrest.position.set(0, 0.72, 0.2);
  backrest.rotation.x = -0.08;
  backrest.castShadow = true;
  chairGroup.add(backrest);

  station.add(chairGroup);

  return station;
}

function buildOfficeCabinetAndPlant(policy: Policy): THREE.Group {
  const group = new THREE.Group();

  const cabinetMat = new THREE.MeshStandardMaterial({ color: '#d6cbb8', roughness: 0.7 });
  const handleMat = new THREE.MeshStandardMaterial({ color: '#3f3f46', metalness: 0.6, roughness: 0.4 });
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.92, 0.52), cabinetMat);
  cabinet.position.set(0, 0.46, 0);
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  group.add(cabinet);

  [0.2, 0.48, 0.76].forEach((gy) => {
    const drawerFace = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.22, 0.02),
      new THREE.MeshStandardMaterial({ color: '#e7decb', roughness: 0.65 })
    );
    drawerFace.position.set(0, gy, 0.265);
    group.add(drawerFace);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.03), handleMat);
    handle.position.set(0, gy, 0.28);
    group.add(handle);
  });

  const archiveBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.32, 0.36),
    new THREE.MeshStandardMaterial({ color: policy.color, roughness: 0.55 })
  );
  archiveBox.position.set(-0.1, 1.08, 0);
  archiveBox.castShadow = true;
  group.add(archiveBox);

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.15, 0.34, 12),
    new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.8 })
  );
  pot.position.set(0.62, 0.17, 0.04);
  pot.castShadow = true;
  group.add(pot);

  const foliageMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.7 });
  [
    [0, 0.48, 0, 0],
    [-0.07, 0.44, 0.05, 0.22],
    [0.07, 0.45, -0.04, -0.2],
    [0.02, 0.46, 0.07, -0.18]
  ].forEach(([lx, ly, lz, rot]) => {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.02), foliageMat);
    leaf.position.set(0.62 + lx, ly, 0.04 + lz);
    leaf.rotation.z = rot;
    leaf.castShadow = true;
    group.add(leaf);
  });

  return group;
}

function buildTechnicalPersonMesh(
  seed: number,
  policy: Policy,
  options: { hasClipboard?: boolean; seated?: boolean } = {}
) {
  const { hasClipboard = false, seated = false } = options;
  const personGroup = new THREE.Group();

  const skinColor = SKIN_TONES[seed % SKIN_TONES.length];
  const hairColor = HAIR_COLORS[(seed * 3) % HAIR_COLORS.length];
  const isWhiteCoat = seed % 3 === 0;
  const topColor = isWhiteCoat ? '#f5f0e6' : seed % 2 === 0 ? policy.color : '#292524';
  const pantsColor = seed % 2 === 0 ? '#1e293b' : '#3f2e21';

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.7 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
  const topMat = new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.8 });
  const accentMat = new THREE.MeshStandardMaterial({ color: policy.accent, roughness: 0.4 });

  if (!seated) {
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.32, 16),
      new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.28 })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.02;
    personGroup.add(shadowDisc);
  }

  let leftLeg: THREE.Mesh;
  let rightLeg: THREE.Mesh;

  if (seated) {
    const thighGeo = new THREE.BoxGeometry(0.13, 0.13, 0.38);
    const shinGeo = new THREE.BoxGeometry(0.12, 0.42, 0.13);

    leftLeg = new THREE.Mesh(thighGeo, pantsMat);
    leftLeg.position.set(-0.1, 0.48, 0.14);
    personGroup.add(leftLeg);

    const leftShin = new THREE.Mesh(shinGeo, pantsMat);
    leftShin.position.set(-0.1, 0.25, 0.29);
    personGroup.add(leftShin);

    rightLeg = new THREE.Mesh(thighGeo, pantsMat);
    rightLeg.position.set(0.1, 0.48, 0.14);
    personGroup.add(rightLeg);

    const rightShin = new THREE.Mesh(shinGeo, pantsMat);
    rightShin.position.set(0.1, 0.25, 0.29);
    personGroup.add(rightShin);
  } else {
    const legGeo = new THREE.BoxGeometry(0.13, 0.56, 0.14);
    leftLeg = new THREE.Mesh(legGeo, pantsMat);
    leftLeg.position.set(-0.1, 0.28, 0);
    leftLeg.castShadow = true;
    personGroup.add(leftLeg);

    rightLeg = new THREE.Mesh(legGeo, pantsMat);
    rightLeg.position.set(0.1, 0.28, 0);
    rightLeg.castShadow = true;
    personGroup.add(rightLeg);
  }

  const yOffset = seated ? -0.06 : 0;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.54, 0.22), topMat);
  torso.position.set(0, 0.82 + yOffset, 0);
  torso.castShadow = true;
  personGroup.add(torso);

  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.03), accentMat);
  badge.position.set(0.09, 0.9 + yOffset, 0.12);
  personGroup.add(badge);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), skinMat);
  head.position.set(0, 1.26 + yOffset, 0);
  head.castShadow = true;
  personGroup.add(head);

  const hairStyle = seed % 3;
  if (hairStyle === 0) {
    const afroHair = new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 16), hairMat);
    afroHair.position.set(0, 1.31 + yOffset, -0.02);
    afroHair.castShadow = true;
    personGroup.add(afroHair);
  } else if (hairStyle === 1) {
    const capHair = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 14), hairMat);
    capHair.position.set(0, 1.28 + yOffset, -0.02);
    personGroup.add(capHair);

    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), hairMat);
    bun.position.set(0, 1.43 + yOffset, -0.11);
    personGroup.add(bun);
  } else {
    const shortHair = new THREE.Mesh(new THREE.SphereGeometry(0.168, 14, 14), hairMat);
    shortHair.position.set(0, 1.29 + yOffset, -0.015);
    personGroup.add(shortHair);
  }

  const armGeo = new THREE.BoxGeometry(0.11, 0.44, 0.11);
  const leftArm = new THREE.Mesh(armGeo, topMat);
  const rightArm = new THREE.Mesh(armGeo, topMat);

  if (seated) {
    leftArm.position.set(-0.23, 0.82 + yOffset, 0.16);
    leftArm.rotation.x = -1.05;
    leftArm.rotation.z = -0.12;
    rightArm.position.set(0.23, 0.82 + yOffset, 0.16);
    rightArm.rotation.x = -1.05;
    rightArm.rotation.z = 0.12;
  } else {
    leftArm.position.set(-0.26, 0.82, 0);
    rightArm.position.set(0.26, 0.82, 0);
  }
  leftArm.castShadow = true;
  rightArm.castShadow = true;
  personGroup.add(leftArm);
  personGroup.add(rightArm);

  if (hasClipboard && !seated) {
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.03, 0.26),
      new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.5 })
    );
    board.position.set(0.24, 0.68, 0.16);
    board.rotation.x = 0.25;
    rightArm.rotation.x = -0.55;
    personGroup.add(board);
  }

  const hitBox = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.4, 1.55, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.y = 0.78;
  personGroup.add(hitBox);

  return { personGroup, leftLeg, rightLeg, leftArm, rightArm, head, hitBox };
}

function buildCityEnvironment(scene: THREE.Scene): {
  vehicles: VehicleAgent[];
  waterMesh: THREE.Mesh;
} {
  const envGroup = new THREE.Group();

  const esplanadeMat = new THREE.MeshStandardMaterial({
    color: '#342921',
    roughness: 0.85,
    metalness: 0.04
  });
  const esplanadeDeck = new THREE.Mesh(new THREE.BoxGeometry(66, 0.12, 54), esplanadeMat);
  esplanadeDeck.position.set(0, 0.01, 0);
  esplanadeDeck.receiveShadow = true;
  envGroup.add(esplanadeDeck);

  const borderMat = new THREE.MeshStandardMaterial({ color: '#7c5836', roughness: 0.65 });
  const borderTop = new THREE.Mesh(new THREE.BoxGeometry(66.8, 0.16, 0.6), borderMat);
  borderTop.position.set(0, 0.03, -27.2);
  envGroup.add(borderTop);

  const borderBottom = new THREE.Mesh(new THREE.BoxGeometry(66.8, 0.16, 0.6), borderMat);
  borderBottom.position.set(0, 0.03, 27.2);
  envGroup.add(borderBottom);

  const borderLeft = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, 54.8), borderMat);
  borderLeft.position.set(-33.2, 0.03, 0);
  envGroup.add(borderLeft);

  const borderRight = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, 54.8), borderMat);
  borderRight.position.set(33.2, 0.03, 0);
  envGroup.add(borderRight);

  const grassMat = new THREE.MeshStandardMaterial({ color: '#1f3a29', roughness: 0.9 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4a3222', roughness: 0.85 });
  const crownColors = ['#15803d', '#166534', '#ca8a04', '#7e22ce', '#0f766e'];

  function addTree(x: number, z: number, scale: number, colorIdx: number) {
    const tree = new THREE.Group();
    tree.position.set(x, 0.08, z);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14 * scale, 0.22 * scale, 1.6 * scale, 7),
      trunkMat
    );
    trunk.position.y = 0.8 * scale;
    trunk.castShadow = true;
    tree.add(trunk);

    const crownMat = new THREE.MeshStandardMaterial({
      color: crownColors[colorIdx % crownColors.length],
      roughness: 0.78
    });

    const mainCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15 * scale, 1), crownMat);
    mainCrown.position.y = 2.15 * scale;
    mainCrown.castShadow = true;
    tree.add(mainCrown);

    const subCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 * scale, 1), crownMat);
    subCrown.position.set(0.45 * scale, 1.85 * scale, 0.35 * scale);
    subCrown.castShadow = true;
    tree.add(subCrown);

    envGroup.add(tree);
  }

  const planterCoords: [number, number, number, number][] = [
    [-31, -24, 1.15, 2], [-31, -12, 1.0, 0], [-31, 0, 1.2, 3], [-31, 12, 0.95, 1], [-31, 24, 1.1, 0],
    [31, -24, 1.1, 3], [31, -12, 1.05, 0], [31, 0, 1.15, 2], [31, 12, 1.0, 1], [31, 24, 1.15, 0],
    [-20, -25.2, 1.0, 0], [-8, -25.2, 1.1, 2], [8, -25.2, 1.05, 1], [20, -25.2, 1.15, 3],
    [-20, 25.2, 1.1, 1], [-8, 25.2, 0.95, 3], [8, 25.2, 1.15, 0], [20, 25.2, 1.05, 2],
    [-42, -30, 1.35, 0], [-45, -8, 1.25, 2], [-41, 16, 1.3, 1], [-38, 34, 1.2, 3],
    [42, -28, 1.3, 1], [44, 6, 1.25, 0], [40, 28, 1.35, 2],
    [-16, 34, 1.25, 0], [0, 35, 1.3, 2], [18, 34, 1.2, 3]
  ];

  planterCoords.forEach(([px, pz, sc, cIdx]) => {
    const planter = new THREE.Mesh(new THREE.CylinderGeometry(1.4 * sc, 1.5 * sc, 0.14, 12), grassMat);
    planter.position.set(px, 0.08, pz);
    planter.receiveShadow = true;
    envGroup.add(planter);
    addTree(px, pz, sc, cIdx);
  });

  const benchWoodMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.7 });
  const lampPostMat = new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.7, roughness: 0.3 });
  const lampBulbMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });

  [
    [-12.2, 0, Math.PI / 2],
    [12.2, 0, -Math.PI / 2],
    [0, -11.5, 0],
    [0, 11.5, Math.PI],
    [-24.5, 24.5, Math.PI / 4],
    [24.5, 24.5, -Math.PI / 4]
  ].forEach(([bx, bz, rotY]) => {
    const bench = new THREE.Group();
    bench.position.set(bx, 0.08, bz);
    bench.rotation.y = rotY;

    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.52), benchWoodMat);
    seat.position.y = 0.42;
    seat.castShadow = true;
    bench.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.42, 0.07), benchWoodMat);
    back.position.set(0, 0.66, -0.22);
    back.rotation.x = -0.15;
    bench.add(back);

    [-0.75, 0.75].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.48), lampPostMat);
      leg.position.set(lx, 0.21, 0);
      bench.add(leg);
    });

    envGroup.add(bench);
  });

  [
    [-32.4, -18], [-32.4, 18], [32.4, -18], [32.4, 18],
    [-16, -26.4], [16, -26.4], [-16, 26.4], [16, 26.4]
  ].forEach(([lx, lz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 3.4, 8), lampPostMat);
    post.position.set(lx, 1.75, lz);
    post.castShadow = true;
    envGroup.add(post);

    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), lampBulbMat);
    globe.position.set(lx, 3.55, lz);
    envGroup.add(globe);
  });

  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 85),
    new THREE.MeshStandardMaterial({
      color: '#0f293a',
      roughness: 0.22,
      metalness: 0.65
    })
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, -0.03, -84);
  envGroup.add(waterMesh);

  const boardwalk = new THREE.Mesh(
    new THREE.BoxGeometry(240, 0.14, 4.2),
    new THREE.MeshStandardMaterial({ color: '#574637', roughness: 0.8 })
  );
  boardwalk.position.set(0, 0.03, -40.5);
  boardwalk.receiveShadow = true;
  envGroup.add(boardwalk);

  const roadMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.9 });
  const roadZ = new THREE.Mesh(new THREE.PlaneGeometry(240, 7.2), roadMat);
  roadZ.rotation.x = -Math.PI / 2;
  roadZ.position.set(0, -0.01, -34.2);
  envGroup.add(roadZ);

  const roadX = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 240), roadMat);
  roadX.rotation.x = -Math.PI / 2;
  roadX.position.set(52, -0.01, 0);
  envGroup.add(roadX);

  const dashMat = new THREE.MeshBasicMaterial({ color: '#eab308' });
  for (let x = -110; x <= 110; x += 6) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.18), dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.01, -34.2);
    envGroup.add(dash);
  }

  const buildingMat1 = new THREE.MeshStandardMaterial({ color: '#27221e', roughness: 0.85 });
  const buildingMat2 = new THREE.MeshStandardMaterial({ color: '#312923', roughness: 0.8 });
  const windowLitMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });

  const cityBlocks: [number, number, number, number, number][] = [
    [66, -24, 8, 14, 8], [68, -6, 9, 20, 10], [65, 14, 8, 12, 9], [67, 32, 10, 16, 8],
    [42, 48, 11, 13, 8], [22, 50, 9, 18, 9], [-4, 52, 12, 15, 8], [-28, 49, 10, 14, 9],
    [-56, 26, 9, 17, 9], [-58, 4, 8, 13, 8], [-55, -20, 10, 19, 9]
  ];

  cityBlocks.forEach(([bx, bz, bw, bh, bd], idx) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, bh / 2 - 0.05, bz);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      idx % 2 === 0 ? buildingMat1 : buildingMat2
    );
    body.castShadow = true;
    bGroup.add(body);

    for (let wy = -bh / 2 + 2.2; wy < bh / 2 - 1.5; wy += 2.6) {
      for (let wx = -bw / 2 + 1.5; wx < bw / 2 - 1.2; wx += 2.2) {
        if ((Math.abs(Math.round(wx + wy)) + idx) % 3 === 0) {
          const win = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.85), windowLitMat);
          win.position.set(wx, wy, bd / 2 + 0.02);
          bGroup.add(win);
        }
      }
    }

    envGroup.add(bGroup);
  });

  const vehicles: VehicleAgent[] = [];
  const vehicleConfigs: {
    axis: 'x' | 'z';
    dir: 1 | -1;
    lane: number;
    start: number;
    speed: number;
    color: string;
    isBus: boolean;
  }[] = [
    { axis: 'x', dir: 1, lane: -32.6, start: -70, speed: 6.5, color: '#0284c7', isBus: true },
    { axis: 'x', dir: -1, lane: -35.8, start: 60, speed: 8.2, color: '#f5f0e6', isBus: false },
    { axis: 'x', dir: 1, lane: -32.6, start: 15, speed: 7.4, color: '#d97706', isBus: false },
    { axis: 'z', dir: 1, lane: 50.4, start: -65, speed: 7.8, color: '#16a34a', isBus: true },
    { axis: 'z', dir: -1, lane: 53.6, start: 55, speed: 8.8, color: '#e11d48', isBus: false }
  ];

  vehicleConfigs.forEach((cfg) => {
    const vGroup = new THREE.Group();
    const bodyLen = cfg.isBus ? 4.4 : 2.3;
    const bodyH = cfg.isBus ? 1.45 : 0.85;
    const bodyW = cfg.isBus ? 1.25 : 1.05;

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW, bodyH, bodyLen),
      new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.4 })
    );
    body.position.y = bodyH / 2 + 0.25;
    body.castShadow = true;
    vGroup.add(body);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW * 0.92, 0.14, bodyLen * 0.85),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 })
    );
    roof.position.y = bodyH + 0.3;
    vGroup.add(roof);

    if (cfg.axis === 'x') {
      vGroup.position.set(cfg.start, 0, cfg.lane);
      vGroup.rotation.y = cfg.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
    } else {
      vGroup.position.set(cfg.lane, 0, cfg.start);
      vGroup.rotation.y = cfg.dir === 1 ? 0 : Math.PI;
    }

    envGroup.add(vGroup);
    vehicles.push({
      group: vGroup,
      axis: cfg.axis,
      dir: cfg.dir,
      speed: cfg.speed,
      limit: 110
    });
  });

  scene.add(envGroup);
  return { vehicles, waterMesh };
}

export default function CPPSGaleriaPage() {
  const [policies, setPolicies] = useState<Policy[]>(INITIAL_POLICIES);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [isAutoTour, setIsAutoTour] = useState<boolean>(false);
  const [tourStep, setTourStep] = useState<number>(0);
  const [tourSpeedMs, setTourSpeedMs] = useState<number>(5500);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showVisitors, setShowVisitors] = useState<boolean>(true);

  const [selectedArtwork, setSelectedArtwork] = useState<{
    policyIndex: number;
    photoIndex: number;
  } | null>(null);

  const [selectedBannerPolicyIndex, setSelectedBannerPolicyIndex] = useState<number | null>(null);

  const [videoModalOpen, setVideoModalOpen] = useState<boolean>(false);
  const [videoSrc, setVideoSrc] = useState<string>(DEFAULT_VIDEO_PATH);
  const [hasActiveVideo, setHasActiveVideo] = useState<boolean>(false);

  const [curatorModalOpen, setCuratorModalOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [tooltip, setTooltip] = useState({
    visible: false,
    x: 0,
    y: 0,
    tag: '',
    title: '',
    sub: '',
    color: '#fbbf24'
  });

  const [formPolicyIdx, setFormPolicyIdx] = useState<number>(0);
  const [formTitle, setFormTitle] = useState<string>('');
  const [formDesc, setFormDesc] = useState<string>('');
  const [formCredits, setFormCredits] = useState<string>('');
  const [formUrl, setFormUrl] = useState<string>('');
  const [formFileDataUrl, setFormFileDataUrl] = useState<string | null>(null);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const modalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const visitorsGroupRef = useRef<THREE.Group | null>(null);
  const videoElementRef = useRef<HTMLVideoElement | null>(null);

  const sceneObjectsRef = useRef<SceneObjectsState>({
    scene: null,
    camera: null,
    controls: null,
    roomObjects: [],
    artworkMeshes: [],
    bannerMeshes: [],
    walkwayStrips: [],
    visitorHitMeshes: [],
    screenPlane: null,
    desiredTarget: new THREE.Vector3(0, 0, 0),
    desiredCameraPos: new THREE.Vector3(56, 48, 56),
    desiredZoom: 0.88,
    isTransitioning: false,
    addFrameToRoom: null
  });

  useEffect(() => {
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }

    INITIAL_POLICIES.forEach((pol, pIdx) => {
      pol.photos.forEach((ph, phIdx) => {
        if (!ph.imageUrl) return;
        const probe = new Image();
        probe.onerror = () => {
          const fallbackUrl = generateArtworkDataURL(pol, ph, phIdx);
          setPolicies((prev) =>
            prev.map((item, idx) =>
              idx === pIdx
                ? {
                    ...item,
                    photos: item.photos.map((pItem, j) =>
                      j === phIdx ? { ...pItem, imageUrl: fallbackUrl } : pItem
                    )
                  }
                : item
            )
          );
        };
        probe.src = ph.imageUrl;
      });
    });
  }, []);

  useEffect(() => {
    if (visitorsGroupRef.current) {
      visitorsGroupRef.current.visible = showVisitors;
    }
  }, [showVisitors]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3400);
  }, []);

  const totalWorksCount = useMemo(
    () => policies.reduce((sum, p) => sum + p.photos.length, 0),
    [policies]
  );

  const filteredPolicies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return policies.map((p, idx) => ({ ...p, originalIndex: idx }));
    return policies
      .map((p, idx) => ({ ...p, originalIndex: idx }))
      .filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.directive.toLowerCase().includes(q) ||
          p.summary.toLowerCase().includes(q) ||
          p.number.includes(q)
      );
  }, [policies, searchQuery]);

  const focusAerial = useCallback((keepTour = false) => {
    if (!keepTour) setIsAutoTour(false);
    setActiveIndex(-1);
    const st = sceneObjectsRef.current;
    st.desiredTarget.set(0, 0, 0);
    st.desiredCameraPos.set(56, 48, 56);
    st.desiredZoom = typeof window !== 'undefined' && window.innerWidth < 640 ? 0.58 : 0.88;
    st.isTransitioning = true;
    st.roomObjects.forEach((r) => {
      if (r.light) r.light.intensity = 0.42;
    });
  }, []);

  const focusCentralPlaza = useCallback((keepTour = false) => {
    if (!keepTour) setIsAutoTour(false);
    setActiveIndex(-2);
    const st = sceneObjectsRef.current;
    st.desiredTarget.set(0, 2.2, 0);
    st.desiredCameraPos.set(18, 15, 18);
    st.desiredZoom = typeof window !== 'undefined' && window.innerWidth < 640 ? 1.85 : 2.55;
    st.isTransitioning = true;
    st.roomObjects.forEach((r) => {
      if (r.light) r.light.intensity = 0.35;
    });
  }, []);

  const focusRoom = useCallback((idx: number, keepTour = false) => {
    if (!keepTour) setIsAutoTour(false);
    const st = sceneObjectsRef.current;
    const room = st.roomObjects[idx];
    if (!room) return;

    setActiveIndex(idx);
    st.desiredTarget.set(room.center.x - 0.6, 1.2, room.center.z - 0.6);
    st.desiredCameraPos.copy(st.desiredTarget).add(new THREE.Vector3(24, 21, 24));
    st.desiredZoom = typeof window !== 'undefined' && window.innerWidth < 640 ? 1.75 : 2.35;
    st.isTransitioning = true;

    st.roomObjects.forEach((r, i) => {
      if (r.light) r.light.intensity = i === idx ? 0.95 : 0.32;
    });
  }, []);

  const focusRoomRef = useRef(focusRoom);
  useEffect(() => {
    focusRoomRef.current = focusRoom;
  }, [focusRoom]);

  useEffect(() => {
    if (!isAutoTour) return;

    const totalSteps = policies.length + 2;
    const runStep = (stepVal: number) => {
      const norm = ((stepVal % totalSteps) + totalSteps) % totalSteps;
      if (norm === 0) focusAerial(true);
      else if (norm === 1) focusCentralPlaza(true);
      else focusRoom(norm - 2, true);
    };

    runStep(tourStep);

    const timer = setInterval(() => {
      setTourStep((prev) => {
        const next = (prev + 1) % totalSteps;
        runStep(next);
        return next;
      });
    }, tourSpeedMs);

    return () => clearInterval(timer);
  }, [isAutoTour, tourSpeedMs, policies.length, focusAerial, focusCentralPlaza, focusRoom]);

  const handleToggleTour = () => {
    if (isAutoTour) {
      setIsAutoTour(false);
      showToast('⏸️ Tour automático pausado. Controle manual ativo.');
    } else {
      const initialStep = activeIndex >= 0 ? activeIndex + 2 : 0;
      setTourStep(initialStep);
      setIsAutoTour(true);
      showToast('🎬 Passeio guiado pelas 17 políticas iniciado!');
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#1c1713');
    scene.fog = new THREE.FogExp2('#1c1713', 0.0042);

    const aspect = window.innerWidth / window.innerHeight;
    const frustumSize = 56;
    const camera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      1,
      400
    );

    camera.position.set(56, 48, 56);
    camera.lookAt(0, 0, 0);
    camera.zoom = window.innerWidth < 640 ? 0.62 : 0.88;
    camera.updateProjectionMatrix();

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minZoom = 0.42;
    controls.maxZoom = 3.8;
    controls.maxPolarAngle = Math.PI / 2.25;
    controls.minPolarAngle = 0.25;
    controls.screenSpacePanning = true;

    controls.addEventListener('start', () => {
      sceneObjectsRef.current.isTransitioning = false;
      setIsAutoTour(false);
    });

    const ambientLight = new THREE.AmbientLight('#f7e8d4', 0.72);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight('#fff1dc', 0.8);
    dirLight.position.set(42, 68, 34);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 10;
    dirLight.shadow.camera.far = 180;
    const dShadow = 62;
    dirLight.shadow.camera.left = -dShadow;
    dirLight.shadow.camera.right = dShadow;
    dirLight.shadow.camera.top = dShadow;
    dirLight.shadow.camera.bottom = -dShadow;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight('#9ec5d6', 0.3);
    fillLight.position.set(-45, 30, -40);
    scene.add(fillLight);

    const groundPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(260, 260),
      new THREE.MeshStandardMaterial({ color: '#211b16', roughness: 0.92, metalness: 0.05 })
    );
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.y = -0.05;
    groundPlane.receiveShadow = true;
    scene.add(groundPlane);

    const { vehicles, waterMesh } = buildCityEnvironment(scene);

    const wallMaterial = new THREE.MeshStandardMaterial({ color: '#e6dac8', roughness: 0.85, metalness: 0.02 });
    const woodTrimMaterial = new THREE.MeshStandardMaterial({ color: '#3a281c', roughness: 0.6, metalness: 0.1 });
    const goldFrameMaterial = new THREE.MeshStandardMaterial({ color: '#c98e3a', roughness: 0.35, metalness: 0.65 });

    const ROOM_SIZE = 10.2;
    const ROOM_SPACING = 12.2;
    const WALL_HEIGHT = 3.6;
    const WALL_THICK = 0.34;
    const PORTAL_WIDTH = 3.4;

    const roomObjects: RoomObject[] = [];
    const artworkMeshes: THREE.Mesh[] = [];
    const bannerMeshes: THREE.Mesh[] = [];
    const walkwayStrips: THREE.Mesh[] = [];

    function buildWallWithPortal(
      roomGroup: THREE.Group,
      orientation: 'horizontal' | 'vertical',
      offsetCoord: number,
      height: number,
      material: THREE.Material,
      addHeaderLintel = true
    ) {
      const sidePanelLen = (ROOM_SIZE - PORTAL_WIDTH) / 2;
      const lintelHeight = 0.72;

      if (orientation === 'horizontal') {
        const leftPier = new THREE.Mesh(new THREE.BoxGeometry(sidePanelLen, height, WALL_THICK), material);
        leftPier.position.set(-ROOM_SIZE / 2 + sidePanelLen / 2, height / 2 + 0.1, offsetCoord);
        leftPier.castShadow = true;
        leftPier.receiveShadow = true;
        roomGroup.add(leftPier);

        const rightPier = new THREE.Mesh(new THREE.BoxGeometry(sidePanelLen, height, WALL_THICK), material);
        rightPier.position.set(ROOM_SIZE / 2 - sidePanelLen / 2, height / 2 + 0.1, offsetCoord);
        rightPier.castShadow = true;
        rightPier.receiveShadow = true;
        roomGroup.add(rightPier);

        if (addHeaderLintel && height > 1.5) {
          const lintel = new THREE.Mesh(new THREE.BoxGeometry(PORTAL_WIDTH, lintelHeight, WALL_THICK), material);
          lintel.position.set(0, height - lintelHeight / 2 + 0.1, offsetCoord);
          lintel.castShadow = true;
          roomGroup.add(lintel);
        }
      } else {
        const topPier = new THREE.Mesh(new THREE.BoxGeometry(WALL_THICK, height, sidePanelLen), material);
        topPier.position.set(offsetCoord, height / 2 + 0.1, -ROOM_SIZE / 2 + sidePanelLen / 2);
        topPier.castShadow = true;
        topPier.receiveShadow = true;
        roomGroup.add(topPier);

        const bottomPier = new THREE.Mesh(new THREE.BoxGeometry(WALL_THICK, height, sidePanelLen), material);
        bottomPier.position.set(offsetCoord, height / 2 + 0.1, ROOM_SIZE / 2 - sidePanelLen / 2);
        bottomPier.castShadow = true;
        bottomPier.receiveShadow = true;
        roomGroup.add(bottomPier);

        if (addHeaderLintel && height > 1.5) {
          const lintel = new THREE.Mesh(new THREE.BoxGeometry(WALL_THICK, lintelHeight, PORTAL_WIDTH), material);
          lintel.position.set(offsetCoord, height - lintelHeight / 2 + 0.1, 0);
          lintel.castShadow = true;
          roomGroup.add(lintel);
        }
      }
    }

    function createPolicyBanner(policyIndex: number, policy: Policy, roomGroup: THREE.Group) {
      const bannerGroup = new THREE.Group();
      // Parede lateral esquerda, painel superior (ao lado das fotografias)
      bannerGroup.position.set(-ROOM_SIZE / 2 + 0.24, 1.88, -3.35);
      bannerGroup.rotation.y = Math.PI / 2;

      const backing = new THREE.Mesh(
        new THREE.BoxGeometry(1.78, 2.52, 0.08),
        goldFrameMaterial
      );
      backing.castShadow = true;
      bannerGroup.add(backing);

      const bannerTex = createPolicyBannerTexture(policy);
      const bannerMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.66, 2.4),
        new THREE.MeshBasicMaterial({ map: bannerTex })
      );
      bannerMesh.position.z = 0.045;
      bannerMesh.userData = { type: 'banner', policyIndex, policy };
      bannerGroup.add(bannerMesh);
      bannerMeshes.push(bannerMesh);

      const topBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 1.88, 10),
        woodTrimMaterial
      );
      topBar.rotation.z = Math.PI / 2;
      topBar.position.set(0, 1.28, 0.05);
      bannerGroup.add(topBar);

      const bottomBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 1.88, 10),
        woodTrimMaterial
      );
      bottomBar.rotation.z = Math.PI / 2;
      bottomBar.position.set(0, -1.28, 0.05);
      bannerGroup.add(bottomBar);

      roomGroup.add(bannerGroup);
    }

    function createFramedArtwork(
      policyIndex: number,
      policy: Policy,
      photo: PhotoItem,
      slotIndex: number,
      roomGroup: THREE.Group
    ) {
      // Slots 0 e 1 na parede de fundo; slot 2+ na parede esquerda inferior (preservando o banner em z=-3.35)
      const wallConfigs = [
        { pos: new THREE.Vector3(-3.35, 1.88, -ROOM_SIZE / 2 + 0.24), rotY: 0 },
        { pos: new THREE.Vector3(3.35, 1.88, -ROOM_SIZE / 2 + 0.24), rotY: 0 },
        { pos: new THREE.Vector3(-ROOM_SIZE / 2 + 0.24, 1.88, 3.35), rotY: Math.PI / 2 }
      ];

      const cfg = wallConfigs[slotIndex % wallConfigs.length];
      const frameGroup = new THREE.Group();
      frameGroup.position.copy(cfg.pos);
      frameGroup.rotation.y = cfg.rotY;

      const frameMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 1.78, 0.12),
        slotIndex % 2 === 0 ? woodTrimMaterial : goldFrameMaterial
      );
      frameMesh.castShadow = true;
      frameGroup.add(frameMesh);

      const matMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.13, 1.56),
        new THREE.MeshBasicMaterial({ color: '#f5ede0' })
      );
      matMesh.position.z = 0.065;
      frameGroup.add(matMesh);

      const artMaterial = new THREE.MeshBasicMaterial({ color: '#ffffff' });
      const artMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.93, 1.36), artMaterial);
      artMesh.position.z = 0.072;
      artMesh.userData = { type: 'artwork', policyIndex, photoIndex: slotIndex, policy, photo };
      frameGroup.add(artMesh);
      artworkMeshes.push(artMesh);

      const lampMesh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.22), woodTrimMaterial);
      lampMesh.position.set(0, 1.24, 0.22);
      frameGroup.add(lampMesh);

      const applyLoadedTexture = (tex: THREE.Texture, imgW: number, imgH: number) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        artMaterial.map = tex;
        artMaterial.needsUpdate = true;

        const ratio = imgW && imgH ? imgW / imgH : 4 / 3;
        let artW = 1.93;
        let artH = 1.36;
        if (ratio < 0.92) {
          artW = 1.32;
          artH = 1.82;
        } else if (ratio > 1.55) {
          artW = 2.08;
          artH = 1.22;
        }

        artMesh.geometry.dispose();
        artMesh.geometry = new THREE.PlaneGeometry(artW, artH);

        matMesh.geometry.dispose();
        matMesh.geometry = new THREE.PlaneGeometry(artW + 0.2, artH + 0.2);

        frameMesh.geometry.dispose();
        frameMesh.geometry = new THREE.BoxGeometry(artW + 0.4, artH + 0.4, 0.12);

        lampMesh.position.y = (artH + 0.4) / 2 + 0.32;
      };

      const loader = new THREE.TextureLoader();
      const fallbackUrl = generateArtworkDataURL(policy, photo, slotIndex);
      const targetUrl = photo.imageUrl || fallbackUrl;

      loader.load(
        targetUrl,
        (tex) => {
          const img = tex.image as HTMLImageElement | undefined;
          applyLoadedTexture(tex, img?.naturalWidth || 640, img?.naturalHeight || 480);
        },
        undefined,
        () => {
          loader.load(fallbackUrl, (fbTex) => {
            applyLoadedTexture(fbTex, 640, 480);
          });
        }
      );

      roomGroup.add(frameGroup);
    }

    INITIAL_POLICIES.forEach((policy, index) => {
      const [col, row] = GRID_SLOTS[index];
      const roomCenter = new THREE.Vector3(col * ROOM_SPACING, 0, row * ROOM_SPACING);

      const roomGroup = new THREE.Group();
      roomGroup.position.copy(roomCenter);

      const floorMesh = new THREE.Mesh(
        new THREE.BoxGeometry(ROOM_SIZE, 0.16, ROOM_SIZE),
        new THREE.MeshStandardMaterial({
          map: createFloorTexture(policy),
          roughness: 0.78,
          metalness: 0.05
        })
      );
      floorMesh.position.y = 0.08;
      floorMesh.receiveShadow = true;
      floorMesh.userData = { type: 'room', policyIndex: index, policy };
      roomGroup.add(floorMesh);

      buildWallWithPortal(roomGroup, 'horizontal', -ROOM_SIZE / 2, WALL_HEIGHT, wallMaterial, true);
      buildWallWithPortal(roomGroup, 'vertical', -ROOM_SIZE / 2, WALL_HEIGHT, wallMaterial, true);
      buildWallWithPortal(roomGroup, 'vertical', ROOM_SIZE / 2, 0.72, wallMaterial, false);
      buildWallWithPortal(roomGroup, 'horizontal', ROOM_SIZE / 2, 0.72, wallMaterial, false);

      const trimMat = new THREE.MeshStandardMaterial({ color: policy.color, roughness: 0.45 });
      const trimBack = new THREE.Mesh(new THREE.BoxGeometry(ROOM_SIZE + 0.1, 0.22, WALL_THICK + 0.08), trimMat);
      trimBack.position.set(0, WALL_HEIGHT + 0.18, -ROOM_SIZE / 2);
      roomGroup.add(trimBack);

      const trimLeft = new THREE.Mesh(new THREE.BoxGeometry(WALL_THICK + 0.08, 0.22, ROOM_SIZE + 0.1), trimMat);
      trimLeft.position.set(-ROOM_SIZE / 2, WALL_HEIGHT + 0.18, 0);
      roomGroup.add(trimLeft);

      const signMesh = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 1.15, 0.18),
        new THREE.MeshBasicMaterial({ map: createRoomSignTexture(policy) })
      );
      signMesh.position.set(0, WALL_HEIGHT + 0.92, -ROOM_SIZE / 2);
      signMesh.userData = { type: 'room', policyIndex: index, policy };
      roomGroup.add(signMesh);

      const roomLight = new THREE.PointLight('#ffdfba', 0.42, 15, 1.6);
      roomLight.position.set(0.5, 3.8, 0.5);
      roomGroup.add(roomLight);

      const workstation1 = buildOfficeWorkstation(policy, index * 3 + 1);
      workstation1.position.set(2.85, 0.16, 2.65);
      workstation1.rotation.y = -Math.PI / 5;
      roomGroup.add(workstation1);

      if (index % 2 === 0) {
        const workstation2 = buildOfficeWorkstation(policy, index * 3 + 2);
        workstation2.position.set(3.15, 0.16, -2.55);
        workstation2.rotation.y = -Math.PI / 2.3;
        roomGroup.add(workstation2);
      }

      const cabinetAndPlant = buildOfficeCabinetAndPlant(policy);
      cabinetAndPlant.position.set(-3.35, 0.16, 3.85);
      cabinetAndPlant.rotation.y = Math.PI / 2;
      roomGroup.add(cabinetAndPlant);

      // Adiciona o banner com o resumo da área na parede esquerda
      createPolicyBanner(index, policy, roomGroup);

      policy.photos.forEach((photo, pIdx) => {
        createFramedArtwork(index, policy, photo, pIdx, roomGroup);
      });

      scene.add(roomGroup);
      roomObjects.push({ policyIndex: index, policy, center: roomCenter, group: roomGroup, floorMesh, light: roomLight });
    });

    const bridgeDeckMat = new THREE.MeshStandardMaterial({ color: '#463527', roughness: 0.65, metalness: 0.15 });
    for (let i = 0; i < roomObjects.length; i++) {
      const currentRoom = roomObjects[i];
      const nextRoom = roomObjects[(i + 1) % roomObjects.length];
      const start = currentRoom.center;
      const end = nextRoom.center;
      const dist = start.distanceTo(end);
      const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
      const angle = Math.atan2(end.x - start.x, end.z - start.z);

      const bridgeMesh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, dist), bridgeDeckMat);
      bridgeMesh.position.set(mid.x, 0.06, mid.z);
      bridgeMesh.rotation.y = angle;
      bridgeMesh.receiveShadow = true;
      scene.add(bridgeMesh);

      const stripMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.16, dist - 2.2),
        new THREE.MeshBasicMaterial({ color: currentRoom.policy.accent, transparent: true, opacity: 0.65 })
      );
      stripMesh.position.set(mid.x, 0.07, mid.z);
      stripMesh.rotation.y = angle;
      scene.add(stripMesh);
      walkwayStrips.push(stripMesh);
    }

    const plazaGroup = new THREE.Group();
    const plazaDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(4.6, 4.9, 0.22, 36),
      new THREE.MeshStandardMaterial({ color: '#3b2c20', roughness: 0.75 })
    );
    plazaDeck.position.y = 0.11;
    plazaDeck.receiveShadow = true;
    plazaGroup.add(plazaDeck);

    const plazaRing = new THREE.Mesh(
      new THREE.RingGeometry(3.8, 4.1, 36),
      new THREE.MeshBasicMaterial({ color: '#d99b43', side: THREE.DoubleSide })
    );
    plazaRing.rotation.x = -Math.PI / 2;
    plazaRing.position.y = 0.23;
    plazaGroup.add(plazaRing);

    const screenPivot = new THREE.Group();
    screenPivot.position.set(0, 2.75, 0);
    screenPivot.rotation.y = Math.PI / 4;

    const screenHousing = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.85, 0.34), woodTrimMaterial);
    screenHousing.castShadow = true;
    screenPivot.add(screenHousing);

    const screenGoldBorder = new THREE.Mesh(new THREE.BoxGeometry(6.55, 3.6, 0.38), goldFrameMaterial);
    screenPivot.add(screenGoldBorder);

    [-2.4, 2.4].forEach((px) => {
      const colMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.8, 12), woodTrimMaterial);
      colMesh.position.set(px, -1.4, 0);
      colMesh.castShadow = true;
      screenPivot.add(colMesh);
    });

    const offscreenCanvas = document.createElement('canvas');
    offscreenCanvas.width = 960;
    offscreenCanvas.height = 500;
    const offCtx = offscreenCanvas.getContext('2d')!;
    const summaryScreenTexture = new THREE.CanvasTexture(offscreenCanvas);
    summaryScreenTexture.colorSpace = THREE.SRGBColorSpace;

    const screenMaterial = new THREE.MeshBasicMaterial({ map: summaryScreenTexture });
    const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(6.25, 3.32), screenMaterial);
    screenPlane.position.z = 0.21;
    screenPlane.userData = { type: 'summaryScreen' };
    screenPivot.add(screenPlane);

    const bgVideo = document.createElement('video');
    bgVideo.src = DEFAULT_VIDEO_PATH;
    bgVideo.crossOrigin = 'anonymous';
    bgVideo.loop = true;
    bgVideo.muted = true;
    bgVideo.playsInline = true;
    videoElementRef.current = bgVideo;

    bgVideo.addEventListener('loadeddata', () => {
      const videoTex = new THREE.VideoTexture(bgVideo);
      videoTex.colorSpace = THREE.SRGBColorSpace;
      screenMaterial.map = videoTex;
      screenMaterial.needsUpdate = true;
      setHasActiveVideo(true);
      bgVideo.play().catch(() => {});
    });

    bgVideo.addEventListener('error', () => {
      screenMaterial.map = summaryScreenTexture;
      screenMaterial.needsUpdate = true;
      setHasActiveVideo(false);
    });

    plazaGroup.add(screenPivot);
    scene.add(plazaGroup);

    const visitorsGroup = new THREE.Group();
    visitorsGroupRef.current = visitorsGroup;
    const visitorAgents: VisitorAgent[] = [];
    const visitorHitMeshes: THREE.Object3D[] = [];

    roomObjects.forEach((room, rIdx) => {
      const worker1Seed = rIdx * 11 + 2;
      const worker1 = buildTechnicalPersonMesh(worker1Seed, room.policy, { seated: true });
      const w1DeskOffset = new THREE.Vector3(2.85, 0.16, 2.65);
      const w1Rot = -Math.PI / 5;
      const w1ChairLocal = new THREE.Vector3(-0.05, 0, 0.44).applyAxisAngle(
        new THREE.Vector3(0, 1, 0),
        w1Rot
      );
      const w1WorldPos = room.center.clone().add(w1DeskOffset).add(w1ChairLocal);
      worker1.personGroup.position.copy(w1WorldPos);
      worker1.personGroup.rotation.y = w1Rot + Math.PI;

      const roleTitle1 = TECHNICAL_ROLES[rIdx % TECHNICAL_ROLES.length];
      worker1.hitBox.userData = {
        type: 'visitor',
        policyIndex: rIdx,
        policy: room.policy,
        roleTitle: roleTitle1,
        actionLabel: 'Monitorando indicadores e planos municipais'
      };
      visitorsGroup.add(worker1.personGroup);
      visitorHitMeshes.push(worker1.hitBox);

      visitorAgents.push({
        group: worker1.personGroup,
        leftLeg: worker1.leftLeg,
        rightLeg: worker1.rightLeg,
        leftArm: worker1.leftArm,
        rightArm: worker1.rightArm,
        head: worker1.head,
        mode: 'work',
        roomIndex: rIdx,
        nextRoomIndex: rIdx,
        progress: 0,
        speed: 0,
        phase: worker1Seed * 1.1,
        basePos: w1WorldPos.clone(),
        baseRotY: w1Rot + Math.PI,
        roleTitle: roleTitle1,
        policy: room.policy
      });

      if (rIdx % 2 === 0) {
        const worker2Seed = rIdx * 11 + 5;
        const worker2 = buildTechnicalPersonMesh(worker2Seed, room.policy, { seated: true });
        const w2DeskOffset = new THREE.Vector3(3.15, 0.16, -2.55);
        const w2Rot = -Math.PI / 2.3;
        const w2ChairLocal = new THREE.Vector3(-0.05, 0, 0.44).applyAxisAngle(
          new THREE.Vector3(0, 1, 0),
          w2Rot
        );
        const w2WorldPos = room.center.clone().add(w2DeskOffset).add(w2ChairLocal);
        worker2.personGroup.position.copy(w2WorldPos);
        worker2.personGroup.rotation.y = w2Rot + Math.PI;

        const roleTitle2 = TECHNICAL_ROLES[(rIdx + 2) % TECHNICAL_ROLES.length];
        worker2.hitBox.userData = {
          type: 'visitor',
          policyIndex: rIdx,
          policy: room.policy,
          roleTitle: roleTitle2,
          actionLabel: 'Articulando ações na rede municipal'
        };
        visitorsGroup.add(worker2.personGroup);
        visitorHitMeshes.push(worker2.hitBox);

        visitorAgents.push({
          group: worker2.personGroup,
          leftLeg: worker2.leftLeg,
          rightLeg: worker2.rightLeg,
          leftArm: worker2.leftArm,
          rightArm: worker2.rightArm,
          head: worker2.head,
          mode: 'work',
          roomIndex: rIdx,
          nextRoomIndex: rIdx,
          progress: 0,
          speed: 0,
          phase: worker2Seed * 1.4,
          basePos: w2WorldPos.clone(),
          baseRotY: w2Rot + Math.PI,
          roleTitle: roleTitle2,
          policy: room.policy
        });
      }

      const obsSeed = rIdx * 7 + 1;
      const obs = buildTechnicalPersonMesh(obsSeed, room.policy, { hasClipboard: true });
      const localOffset = new THREE.Vector3(-2.6, 0.16, -2.5 + (rIdx % 3) * 0.45);
      const worldPos = room.center.clone().add(localOffset);
      obs.personGroup.position.copy(worldPos);

      const lookTarget = room.center.clone().add(new THREE.Vector3(-ROOM_SIZE / 2, 0.16, -3.35));
      const angleToArt = Math.atan2(lookTarget.x - worldPos.x, lookTarget.z - worldPos.z);
      obs.personGroup.rotation.y = angleToArt;

      const obsRole = TECHNICAL_ROLES[(rIdx + 1) % TECHNICAL_ROLES.length];
      obs.hitBox.userData = {
        type: 'visitor',
        policyIndex: rIdx,
        policy: room.policy,
        roleTitle: obsRole,
        actionLabel: 'Analisando painel resumo da política na sala'
      };
      visitorsGroup.add(obs.personGroup);
      visitorHitMeshes.push(obs.hitBox);

      visitorAgents.push({
        group: obs.personGroup,
        leftLeg: obs.leftLeg,
        rightLeg: obs.rightLeg,
        leftArm: obs.leftArm,
        rightArm: obs.rightArm,
        head: obs.head,
        mode: 'observe',
        roomIndex: rIdx,
        nextRoomIndex: (rIdx + 1) % roomObjects.length,
        progress: 0,
        speed: 0,
        phase: obsSeed * 1.3,
        basePos: worldPos.clone(),
        baseRotY: angleToArt,
        roleTitle: obsRole,
        policy: room.policy
      });
    });

    const numWalkers = 10;
    for (let w = 0; w < numWalkers; w++) {
      const startRoomIdx = (w * 2) % roomObjects.length;
      const nextRoomIdx = (startRoomIdx + 1) % roomObjects.length;
      const policy = roomObjects[startRoomIdx].policy;
      const seed = 100 + w * 5;

      const walker = buildTechnicalPersonMesh(seed, policy, { hasClipboard: w % 2 === 1 });
      const roleTitle = TECHNICAL_ROLES[w % TECHNICAL_ROLES.length];
      walker.hitBox.userData = {
        type: 'visitor',
        policyIndex: startRoomIdx,
        policy,
        roleTitle,
        actionLabel: 'Em deslocamento entre as salas da CPPS'
      };

      visitorsGroup.add(walker.personGroup);
      visitorHitMeshes.push(walker.hitBox);

      visitorAgents.push({
        group: walker.personGroup,
        leftLeg: walker.leftLeg,
        rightLeg: walker.rightLeg,
        leftArm: walker.leftArm,
        rightArm: walker.rightArm,
        head: walker.head,
        mode: 'walk',
        roomIndex: startRoomIdx,
        nextRoomIndex: nextRoomIdx,
        progress: (w * 0.37) % 1,
        speed: 0.14 + (w % 4) * 0.025,
        phase: w * 2.1,
        basePos: new THREE.Vector3(),
        baseRotY: 0,
        roleTitle,
        policy
      });
    }

    [
      { pos: new THREE.Vector3(2.8, 0.22, 3.1), target: new THREE.Vector3(0, 0.22, 0), seed: 201 },
      { pos: new THREE.Vector3(3.4, 0.22, 2.2), target: new THREE.Vector3(0, 0.22, 0), seed: 202 },
      { pos: new THREE.Vector3(-12.2, 0.08, 1.4), target: new THREE.Vector3(-12.2, 0.08, 0), seed: 203 },
      { pos: new THREE.Vector3(12.2, 0.08, -1.4), target: new THREE.Vector3(12.2, 0.08, 0), seed: 204 }
    ].forEach((plazaVisitor, idx) => {
      const pol = INITIAL_POLICIES[idx];
      const v = buildTechnicalPersonMesh(plazaVisitor.seed, pol, { hasClipboard: idx === 0 });
      v.personGroup.position.copy(plazaVisitor.pos);
      const rot = Math.atan2(
        plazaVisitor.target.x - plazaVisitor.pos.x,
        plazaVisitor.target.z - plazaVisitor.pos.z
      );
      v.personGroup.rotation.y = rot;

      v.hitBox.userData = {
        type: 'visitor',
        policyIndex: -2,
        policy: pol,
        roleTitle: idx < 2 ? 'Coordenação CPPS / DAPS POA' : 'Equipe Municipal • SMS POA',
        actionLabel:
          idx < 2 ? 'Acompanhando painel geral no pátio central' : 'Conversando na esplanada'
      };

      visitorsGroup.add(v.personGroup);
      visitorHitMeshes.push(v.hitBox);

      visitorAgents.push({
        group: v.personGroup,
        leftLeg: v.leftLeg,
        rightLeg: v.rightLeg,
        leftArm: v.leftArm,
        rightArm: v.rightArm,
        head: v.head,
        mode: 'observe',
        roomIndex: 0,
        nextRoomIndex: 1,
        progress: 0,
        speed: 0,
        phase: idx * 1.9,
        basePos: plazaVisitor.pos.clone(),
        baseRotY: rot,
        roleTitle: idx < 2 ? 'Coordenação CPPS / DAPS POA' : 'Equipe Municipal • SMS POA',
        policy: pol
      });
    });

    scene.add(visitorsGroup);

    sceneObjectsRef.current = {
      ...sceneObjectsRef.current,
      scene,
      camera,
      controls,
      roomObjects,
      artworkMeshes,
      bannerMeshes,
      walkwayStrips,
      visitorHitMeshes,
      screenPlane,
      addFrameToRoom: (policyIdx: number, policyObj: Policy, photoObj: PhotoItem, slotIdx: number) => {
        const rObj = roomObjects[policyIdx];
        if (rObj) createFramedArtwork(policyIdx, policyObj, photoObj, slotIdx, rObj.group);
      }
    };

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);

      if (visitorsGroup.visible) {
        const visitorHits = raycaster.intersectObjects(visitorHitMeshes, false);
        if (visitorHits.length > 0) {
          const { roleTitle, actionLabel, policy } = visitorHits[0].object.userData as {
            roleTitle: string;
            actionLabel: string;
            policy: Policy;
          };
          renderer.domElement.style.cursor = 'pointer';
          setTooltip({
            visible: true,
            x: Math.min(e.clientX, window.innerWidth - 270),
            y: Math.min(e.clientY, window.innerHeight - 100),
            tag: `Equipe Técnica • ${policy.shortTitle}`,
            title: roleTitle,
            sub: actionLabel,
            color: policy.accent
          });
          return;
        }
      }

      const screenHits = raycaster.intersectObject(screenPlane, false);
      if (screenHits.length > 0) {
        renderer.domElement.style.cursor = 'pointer';
        setTooltip({
          visible: true,
          x: Math.min(e.clientX, window.innerWidth - 270),
          y: Math.min(e.clientY, window.innerHeight - 100),
          tag: 'Pátio Central • CPPS POA',
          title: 'Telão Institucional das 17 Políticas',
          sub: 'Clique para assistir em tela ampla ou carregar vídeo (.mp4)',
          color: '#76c7c0'
        });
        return;
      }

      const bannerHits = raycaster.intersectObjects(bannerMeshes, false);
      if (bannerHits.length > 0) {
        const { policy } = bannerHits[0].object.userData as { policy: Policy };
        renderer.domElement.style.cursor = 'pointer';
        setTooltip({
          visible: true,
          x: Math.min(e.clientX, window.innerWidth - 270),
          y: Math.min(e.clientY, window.innerHeight - 100),
          tag: `Banner Resumo • ${policy.number}`,
          title: `Atuação: ${policy.shortTitle}`,
          sub: 'Clique para ler o resumo completo e as entregas da área',
          color: policy.accent
        });
        return;
      }

      const artHits = raycaster.intersectObjects(artworkMeshes, false);
      if (artHits.length > 0) {
        const { policy, photo } = artHits[0].object.userData as { policy: Policy; photo: PhotoItem };
        renderer.domElement.style.cursor = 'pointer';
        setTooltip({
          visible: true,
          x: Math.min(e.clientX, window.innerWidth - 270),
          y: Math.min(e.clientY, window.innerHeight - 100),
          tag: `Obra • ${policy.shortTitle}`,
          title: photo.title,
          sub: 'Clique para abrir a fotografia ampliada',
          color: policy.accent
        });
        return;
      }

      const roomHits = raycaster.intersectObjects(
        roomObjects.map((r) => r.floorMesh),
        false
      );
      if (roomHits.length > 0) {
        const { policy } = roomHits[0].object.userData as { policy: Policy };
        renderer.domElement.style.cursor = 'pointer';
        setTooltip({
          visible: true,
          x: Math.min(e.clientX, window.innerWidth - 270),
          y: Math.min(e.clientY, window.innerHeight - 100),
          tag: `Sala ${policy.number} • CPPS`,
          title: policy.title,
          sub: 'Clique para aproximar a câmera nesta sala',
          color: policy.accent
        });
        return;
      }

      renderer.domElement.style.cursor = 'grab';
      setTooltip((prev) => (prev.visible ? { ...prev, visible: false } : prev));
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);

      if (visitorsGroup.visible) {
        const visitorHits = raycaster.intersectObjects(visitorHitMeshes, false);
        if (visitorHits.length > 0) {
          const { policyIndex } = visitorHits[0].object.userData as { policyIndex: number };
          if (policyIndex >= 0) focusRoomRef.current(policyIndex, false);
          return;
        }
      }

      const screenHits = raycaster.intersectObject(screenPlane, false);
      if (screenHits.length > 0) {
        setIsAutoTour(false);
        setVideoModalOpen(true);
        return;
      }

      const bannerHits = raycaster.intersectObjects(bannerMeshes, false);
      if (bannerHits.length > 0) {
        setIsAutoTour(false);
        const { policyIndex } = bannerHits[0].object.userData as { policyIndex: number };
        setSelectedBannerPolicyIndex(policyIndex);
        return;
      }

      const artHits = raycaster.intersectObjects(artworkMeshes, false);
      if (artHits.length > 0) {
        setIsAutoTour(false);
        const { policyIndex, photoIndex } = artHits[0].object.userData as {
          policyIndex: number;
          photoIndex: number;
        };
        setSelectedArtwork({ policyIndex, photoIndex });
        return;
      }

      const roomHits = raycaster.intersectObjects(
        roomObjects.map((r) => r.floorMesh),
        false
      );
      if (roomHits.length > 0) {
        const { policyIndex } = roomHits[0].object.userData as { policyIndex: number };
        focusRoomRef.current(policyIndex, false);
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const newAspect = window.innerWidth / window.innerHeight;
      camera.left = (-frustumSize * newAspect) / 2;
      camera.right = (frustumSize * newAspect) / 2;
      camera.top = frustumSize / 2;
      camera.bottom = -frustumSize / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    const startTime = performance.now();
    function renderSummaryFrame(now: number) {
      const elapsed = (now - startTime) / 1000;
      const slideDuration = 3.2;
      const totalSlides = INITIAL_POLICIES.length + 1;
      const slideIndex = Math.floor(elapsed / slideDuration) % totalSlides;
      const slideProgress = (elapsed % slideDuration) / slideDuration;
      const W = offscreenCanvas.width;
      const H = offscreenCanvas.height;

      if (slideIndex === 0) {
        const grad = offCtx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, '#1f1712');
        grad.addColorStop(1, '#3b2718');
        offCtx.fillStyle = grad;
        offCtx.fillRect(0, 0, W, H);

        offCtx.save();
        offCtx.strokeStyle = 'rgba(217, 155, 67, 0.22)';
        offCtx.lineWidth = 3;
        offCtx.beginPath();
        offCtx.arc(W - 160, H / 2, 160 + Math.sin(elapsed * 2) * 10, 0, Math.PI * 2);
        offCtx.stroke();
        offCtx.restore();

        offCtx.fillStyle = '#d99b43';
        offCtx.font = 'bold 20px sans-serif';
        offCtx.fillText('COORDENAÇÃO DE POLÍTICAS PÚBLICAS DE SAÚDE • DAPS / SMS POA', 56, 95);

        offCtx.fillStyle = '#f7efe4';
        offCtx.font = 'bold 46px Georgia, serif';
        offCtx.fillText('17 Políticas Públicas de Saúde', 56, 175);
        offCtx.fillText('de Porto Alegre', 56, 232);

        offCtx.fillStyle = '#d6c5b3';
        offCtx.font = '22px sans-serif';
        offCtx.fillText('Equidade, integralidade e cuidado em rede na Atenção Primária à Saúde.', 56, 305);

        INITIAL_POLICIES.forEach((p, idx) => {
          offCtx.fillStyle = p.color;
          offCtx.fillRect(56 + idx * 48, 360, 38, 16);
        });

        offCtx.fillStyle = '#76c7c0';
        offCtx.font = 'bold 18px sans-serif';
        offCtx.fillText('▶ Clique neste telão para ampliar ou carregar vídeo institucional (.mp4)', 56, 435);
      } else {
        const p = INITIAL_POLICIES[slideIndex - 1];
        const grad = offCtx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, '#1d1612');
        grad.addColorStop(1, p.color);
        offCtx.fillStyle = grad;
        offCtx.fillRect(0, 0, W, H);

        offCtx.fillStyle = 'rgba(20, 15, 12, 0.78)';
        offCtx.fillRect(42, 42, W - 84, H - 84);

        offCtx.fillStyle = p.color;
        offCtx.fillRect(42, 42, 14, H - 84);

        offCtx.fillStyle = p.accent;
        offCtx.font = 'bold 22px sans-serif';
        offCtx.fillText(`SALA ${p.number} DE 17 • REDE MUNICIPAL SUS POA`, 84, 105);

        offCtx.fillStyle = '#f7efe4';
        offCtx.font = 'bold 40px Georgia, serif';
        offCtx.fillText(p.title, 84, 172);

        offCtx.fillStyle = '#e5d8c8';
        offCtx.font = '22px sans-serif';
        const words = p.directive.split(' ');
        let line = '';
        let ly = 235;
        words.forEach((w) => {
          const test = line + w + ' ';
          if (offCtx.measureText(test).width > W - 180) {
            offCtx.fillText(line, 84, ly);
            line = w + ' ';
            ly += 34;
          } else {
            line = test;
          }
        });
        offCtx.fillText(line, 84, ly);

        offCtx.fillStyle = p.accent;
        offCtx.font = 'bold 19px sans-serif';
        offCtx.fillText('Secretaria Municipal de Saúde • Porto Alegre/RS', 84, 385);
      }

      offCtx.fillStyle = 'rgba(255,255,255,0.18)';
      offCtx.fillRect(0, H - 10, W, 10);
      offCtx.fillStyle = '#d99b43';
      offCtx.fillRect(0, H - 10, W * slideProgress, 10);

      summaryScreenTexture.needsUpdate = true;

      if (modalCanvasRef.current) {
        const mCtx = modalCanvasRef.current.getContext('2d');
        if (mCtx) mCtx.drawImage(offscreenCanvas, 0, 0);
      }
    }

    let prevTime = performance.now();
    let animFrameId: number;

    const animate = (now: number = performance.now()) => {
      animFrameId = requestAnimationFrame(animate);
      const dt = Math.min((now - prevTime) / 1000, 0.1);
      prevTime = now;
      const tSec = now * 0.001;

      renderSummaryFrame(now);

      const pulseOpacity = 0.45 + 0.35 * Math.sin(now * 0.003);
      walkwayStrips.forEach((strip) => {
        (strip.material as THREE.MeshBasicMaterial).opacity = pulseOpacity;
      });

      (waterMesh.material as THREE.MeshStandardMaterial).roughness =
        0.2 + Math.sin(tSec * 1.4) * 0.04;

      vehicles.forEach((v) => {
        if (v.axis === 'x') {
          v.group.position.x += v.dir * v.speed * dt;
          if (v.dir === 1 && v.group.position.x > v.limit) v.group.position.x = -v.limit;
          if (v.dir === -1 && v.group.position.x < -v.limit) v.group.position.x = v.limit;
        } else {
          v.group.position.z += v.dir * v.speed * dt;
          if (v.dir === 1 && v.group.position.z > v.limit) v.group.position.z = -v.limit;
          if (v.dir === -1 && v.group.position.z < -v.limit) v.group.position.z = v.limit;
        }
      });

      if (visitorsGroup.visible) {
        visitorAgents.forEach((agent) => {
          if (agent.mode === 'walk') {
            agent.progress += agent.speed * dt;
            if (agent.progress >= 1) {
              agent.progress -= 1;
              agent.roomIndex = agent.nextRoomIndex;
              agent.nextRoomIndex = (agent.nextRoomIndex + 1) % roomObjects.length;
              const newPolicy = roomObjects[agent.roomIndex].policy;
              agent.policy = newPolicy;
              const hitMesh = agent.group.children[agent.group.children.length - 1];
              if (hitMesh) {
                hitMesh.userData.policyIndex = agent.roomIndex;
                hitMesh.userData.policy = newPolicy;
              }
            }

            const startCenter = roomObjects[agent.roomIndex].center;
            const endCenter = roomObjects[agent.nextRoomIndex].center;
            const currentPos = new THREE.Vector3().lerpVectors(startCenter, endCenter, agent.progress);
            const stride = Math.sin(tSec * 7.5 + agent.phase);

            agent.group.position.set(currentPos.x, 0.16 + Math.abs(stride) * 0.035, currentPos.z);
            agent.group.rotation.y = Math.atan2(
              endCenter.x - startCenter.x,
              endCenter.z - startCenter.z
            );

            agent.leftLeg.rotation.x = stride * 0.45;
            agent.rightLeg.rotation.x = -stride * 0.45;
            agent.leftArm.rotation.x = -stride * 0.35;
            agent.rightArm.rotation.x = stride * 0.35;
          } else if (agent.mode === 'work') {
            const typing = Math.sin(tSec * 14 + agent.phase);
            agent.leftArm.rotation.x = -1.05 + typing * 0.09;
            agent.rightArm.rotation.x = -1.05 - typing * 0.09;
            agent.group.rotation.y = agent.baseRotY + Math.sin(tSec * 1.1 + agent.phase) * 0.08;
          } else {
            const idleWave = Math.sin(tSec * 1.8 + agent.phase);
            agent.group.rotation.y = agent.baseRotY + idleWave * 0.14;
            agent.group.position.y = agent.basePos.y + Math.sin(tSec * 2.4 + agent.phase) * 0.012;
            agent.leftArm.rotation.z = 0.06 + Math.max(0, idleWave) * 0.18;
          }
        });
      }

      const st = sceneObjectsRef.current;
      if (st.isTransitioning) {
        controls.target.lerp(st.desiredTarget, 0.065);
        camera.position.lerp(st.desiredCameraPos, 0.065);
        camera.zoom = THREE.MathUtils.lerp(camera.zoom, st.desiredZoom, 0.065);
        camera.updateProjectionMatrix();

        if (
          controls.target.distanceTo(st.desiredTarget) < 0.04 &&
          Math.abs(camera.zoom - st.desiredZoom) < 0.01
        ) {
          st.isTransitioning = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animFrameId);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      bgVideo.pause();
      renderer.dispose();
      if (container.contains(domEl)) container.removeChild(domEl);
    };
  }, []);

  const handleLoadCustomVideo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const objUrl = URL.createObjectURL(f);
    setVideoSrc(objUrl);
    setHasActiveVideo(true);

    if (videoElementRef.current && sceneObjectsRef.current.screenPlane) {
      const bgVid = videoElementRef.current;
      bgVid.src = objUrl;
      bgVid.load();
      bgVid.play().catch(() => {});
      const vTex = new THREE.VideoTexture(bgVid);
      vTex.colorSpace = THREE.SRGBColorSpace;
      const mat = sceneObjectsRef.current.screenPlane.material as THREE.MeshBasicMaterial;
      mat.map = vTex;
      mat.needsUpdate = true;
    }

    showToast('🎬 Vídeo carregado no telão central!');
  };

  const handleAddPhotoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetPolicy = policies[formPolicyIdx];
    if (!targetPolicy) return;

    const finalImg =
      formFileDataUrl ||
      formUrl.trim() ||
      generateArtworkDataURL(
        targetPolicy,
        { title: formTitle, motif: 'sunburst' },
        targetPolicy.photos.length
      );

    const newPhoto: PhotoItem = {
      title: formTitle.trim(),
      date: 'Porto Alegre • RS',
      description: formDesc.trim(),
      credits: formCredits.trim() || 'Acervo CPPS / SMS Porto Alegre',
      imageUrl: finalImg
    };

    const slotIdx = targetPolicy.photos.length;
    setPolicies((prev) =>
      prev.map((pol, idx) =>
        idx === formPolicyIdx ? { ...pol, photos: [...pol.photos, newPhoto] } : pol
      )
    );

    if (sceneObjectsRef.current.addFrameToRoom) {
      sceneObjectsRef.current.addFrameToRoom(formPolicyIdx, targetPolicy, newPhoto, slotIdx);
    }

    setCuratorModalOpen(false);
    setFormTitle('');
    setFormDesc('');
    setFormCredits('');
    setFormUrl('');
    setFormFileDataUrl(null);
    focusRoom(formPolicyIdx, false);
    showToast(`✅ Foto pendurada na sala "${targetPolicy.shortTitle}"!`);
  };

  const activePolicy = activeIndex >= 0 ? policies[activeIndex] : null;
  const totalTourSteps = policies.length + 2;
  const tourProgressPct = Math.round(((tourStep + 1) / totalTourSteps) * 100);

  const modalPolicy = selectedArtwork ? policies[selectedArtwork.policyIndex] : null;
  const modalPhoto =
    modalPolicy && selectedArtwork ? modalPolicy.photos[selectedArtwork.photoIndex] : null;

  const bannerPolicy =
    selectedBannerPolicyIndex !== null ? policies[selectedBannerPolicyIndex] : null;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#1c1713] text-[#f7efe4] select-none font-sans">
      <div ref={mountRef} className="fixed inset-0 w-full h-full z-0 cursor-grab active:cursor-grabbing" />

      {tooltip.visible && (
        <div
          style={{ left: tooltip.x + 14, top: tooltip.y + 14 }}
          className="fixed z-40 pointer-events-none bg-[#221b16]/90 backdrop-blur-md border border-amber-300/30 rounded-xl px-3.5 py-2.5 max-w-xs shadow-2xl"
        >
          <div
            style={{ color: tooltip.color }}
            className="text-[10px] uppercase tracking-widest font-bold"
          >
            {tooltip.tag}
          </div>
          <div className="text-sm font-semibold text-stone-100 leading-snug mt-0.5">
            {tooltip.title}
          </div>
          <div className="text-xs text-stone-300/80 mt-0.5">{tooltip.sub}</div>
        </div>
      )}

      <header className="fixed top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        <div className="bg-[#221b16]/85 backdrop-blur-md border border-amber-200/20 shadow-xl rounded-2xl px-4 py-3 flex items-center gap-3.5 pointer-events-auto">
          <button
            onClick={() => setSidebarOpen((v) => !v)}
            title="Alternar menu das 17 políticas"
            className="p-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/25 text-amber-200 transition active:scale-95"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-300/90">
                DAPS / SMS Porto Alegre
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-stone-100 leading-tight font-serif tracking-wide">
              CPPS
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          <button
            onClick={handleToggleTour}
            className={`backdrop-blur-md px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 border transition active:scale-95 shadow-lg ${
              isAutoTour
                ? 'bg-amber-500 text-stone-950 border-amber-300'
                : 'bg-[#221b16]/85 hover:bg-amber-500/20 text-amber-200 border-amber-400/40'
            }`}
          >
            {isAutoTour ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 text-amber-400" />}
            <span>{isAutoTour ? 'Pausar Tour' : 'Tour Automático'}</span>
          </button>

          <button
            onClick={() => setShowVisitors((v) => !v)}
            title="Mostrar ou ocultar equipes técnicas"
            className={`backdrop-blur-md px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 border transition active:scale-95 shadow-lg ${
              showVisitors
                ? 'bg-[#221b16]/85 hover:bg-stone-800/90 text-amber-200 border-amber-300/30'
                : 'bg-[#221b16]/65 text-stone-400 border-stone-200/15'
            }`}
          >
            <Users className="w-4 h-4 text-amber-400" />
            <span className="hidden lg:inline">Equipes</span>
          </button>

          <button
            onClick={() => {
              setIsAutoTour(false);
              setVideoModalOpen(true);
            }}
            className="bg-[#221b16]/85 backdrop-blur-md hover:bg-stone-800/90 text-stone-100 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 border border-stone-200/20 transition active:scale-95 shadow-lg"
          >
            <MonitorPlay className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">Vídeo Central</span>
          </button>

          <button
            onClick={() => focusAerial(false)}
            className="bg-[#221b16]/85 backdrop-blur-md hover:bg-stone-800/90 text-stone-100 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 border border-amber-300/25 transition active:scale-95 shadow-lg"
          >
            <Home className="w-4 h-4 text-amber-400" />
            <span className="hidden md:inline">Visão Geral</span>
          </button>

          <button
            onClick={() => {
              setIsAutoTour(false);
              if (activeIndex >= 0) setFormPolicyIdx(activeIndex);
              setCuratorModalOpen(true);
            }}
            className="bg-amber-500 hover:bg-amber-400 text-stone-950 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-lg transition active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Foto</span>
          </button>
        </div>
      </header>

      <aside
        className={`fixed top-24 bottom-28 left-4 z-20 w-80 max-w-[calc(100vw-2rem)] bg-[#221b16]/88 backdrop-blur-md border border-amber-200/20 shadow-2xl rounded-2xl flex flex-col overflow-hidden transition-all duration-300 ${
          sidebarOpen ? 'translate-x-0 opacity-100' : '-translate-x-[120%] opacity-0 pointer-events-none'
        }`}
      >
        <div className="p-4 border-b border-stone-200/15">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Políticas Públicas (17)
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 font-semibold">
              {totalWorksCount} fotos
            </span>
          </div>
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filtrar política..."
              className="w-full bg-stone-950/60 border border-stone-200/15 rounded-xl pl-8 pr-3 py-2 text-xs text-stone-100 placeholder-stone-400 focus:outline-none focus:border-amber-400/60"
            />
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2.5" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
          {filteredPolicies.map((policy) => {
            const isActive = activeIndex === policy.originalIndex;
            return (
              <button
                key={policy.id}
                onClick={() => {
                  focusRoom(policy.originalIndex, false);
                  if (typeof window !== 'undefined' && window.innerWidth < 768) setSidebarOpen(false);
                }}
                className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 transition ${
                  isActive
                    ? 'bg-amber-500/25 border border-amber-400/50 text-stone-100'
                    : 'hover:bg-stone-800/65 border border-transparent text-stone-200/90'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    style={{ backgroundColor: policy.color }}
                    className="w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-bold text-stone-950 shrink-0"
                  >
                    {policy.number}
                  </span>
                  <div className="text-xs font-semibold truncate">{policy.title}</div>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-stone-950/60 text-stone-300 shrink-0 flex items-center gap-1">
                  {policy.photos.length} <Camera className="w-3 h-3" />
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 bg-[#221b16]/88 backdrop-blur-md border border-amber-300/25 shadow-2xl rounded-2xl px-4 py-3 flex flex-col gap-2 w-[92vw] max-w-2xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              style={{
                backgroundColor:
                  activeIndex === -1
                    ? '#d99b43'
                    : activeIndex === -2
                    ? '#76c7c0'
                    : activePolicy?.color
              }}
              className="w-3.5 h-3.5 rounded-full shrink-0 shadow"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase tracking-widest text-amber-300/90 font-bold">
                  {activeIndex === -1
                    ? 'Visão Panorâmica • CPPS Porto Alegre'
                    : activeIndex === -2
                    ? 'Pátio Central • Apresentação Geral'
                    : `Política ${activePolicy?.number} de 17 • Rede Municipal`}
                </span>
                {isAutoTour && (
                  <span className="text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500 text-stone-950 font-extrabold">
                    Tour Ativo
                  </span>
                )}
              </div>
              <div className="text-xs sm:text-sm font-bold text-stone-100 truncate">
                {activeIndex === -1
                  ? 'Coordenação de Políticas Públicas de Saúde — SMS Porto Alegre'
                  : activeIndex === -2
                  ? 'Telão Institucional — Panorama das 17 Políticas Públicas de Saúde'
                  : activePolicy?.title}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 pl-3 border-l border-stone-200/15 shrink-0">
            {activePolicy && (
              <button
                onClick={() => setSelectedBannerPolicyIndex(activeIndex)}
                title="Ler resumo completo da área"
                className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/30 text-[11px] font-semibold text-amber-200 flex items-center gap-1 transition"
              >
                <FileText className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Resumo</span>
              </button>
            )}
            <select
              value={tourSpeedMs}
              onChange={(e) => setTourSpeedMs(Number(e.target.value))}
              title="Ritmo do passeio automático"
              className="bg-stone-950/70 border border-stone-200/15 rounded-lg px-2 py-1 text-[11px] text-stone-200 focus:outline-none"
            >
              <option value={5500}>Normal (5.5s)</option>
              <option value={3500}>Rápido (3.5s)</option>
              <option value={8500}>Exposição (8.5s)</option>
            </select>
            <button
              onClick={() =>
                focusRoom(activeIndex <= 0 ? policies.length - 1 : activeIndex - 1, false)
              }
              title="Sala Anterior"
              className="p-1.5 rounded-lg hover:bg-stone-700/60 text-stone-200 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() =>
                focusRoom(activeIndex >= policies.length - 1 ? 0 : activeIndex + 1, false)
              }
              title="Próxima Sala"
              className="p-1.5 rounded-lg hover:bg-stone-700/60 text-stone-200 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <p className="text-xs text-stone-200/90 leading-relaxed bg-stone-950/45 rounded-xl px-3 py-2 border border-stone-200/10">
          {activeIndex === -1
            ? 'Todas as 17 políticas públicas contam com salas conectadas, banner resumo na parede esquerda, registros fotográficos e estações de trabalho.'
            : activeIndex === -2
            ? 'Síntese da Coordenação de Políticas Públicas de Saúde (CPPS/DAPS): promovendo equidade, acesso universal e cuidado integral em Porto Alegre.'
            : activePolicy?.summary}
        </p>

        {isAutoTour && (
          <div className="w-full bg-stone-950/80 h-1.5 rounded-full overflow-hidden">
            <div
              style={{ width: `${tourProgressPct}%` }}
              className="bg-gradient-to-r from-amber-400 to-emerald-400 h-full transition-all duration-300"
            />
          </div>
        )}
      </div>

      {/* Modal de Leitura Ampla do Banner Resumo */}
      {bannerPolicy && selectedBannerPolicyIndex !== null && (
        <div
          onClick={() => setSelectedBannerPolicyIndex(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#221b16]/95 border border-amber-300/30 rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
          >
            <div
              style={{ backgroundColor: bannerPolicy.color }}
              className="px-6 py-5 flex items-start justify-between gap-4 text-stone-950"
            >
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-widest opacity-85">
                  Painel Curatorial • Política {bannerPolicy.number} de 17
                </span>
                <h2 className="text-xl sm:text-2xl font-bold font-serif leading-tight mt-0.5 text-white">
                  {bannerPolicy.title}
                </h2>
              </div>
              <button
                onClick={() => setSelectedBannerPolicyIndex(null)}
                className="p-2 rounded-xl bg-black/25 hover:bg-black/40 text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              <div>
                <h3
                  style={{ color: bannerPolicy.accent }}
                  className="text-xs font-bold uppercase tracking-wider mb-1.5"
                >
                  Diretriz Estratégica
                </h3>
                <p className="text-sm text-stone-200/90 leading-relaxed">
                  {bannerPolicy.directive}
                </p>
              </div>

              <div className="bg-stone-950/55 border border-stone-200/10 rounded-2xl p-4">
                <h3
                  style={{ color: bannerPolicy.accent }}
                  className="text-xs font-bold uppercase tracking-wider mb-1.5"
                >
                  Resumo das Ações Realizadas
                </h3>
                <p className="text-sm text-stone-100 leading-relaxed">
                  {bannerPolicy.summary}
                </p>
              </div>

              <div>
                <h3
                  style={{ color: bannerPolicy.accent }}
                  className="text-xs font-bold uppercase tracking-wider mb-2.5"
                >
                  Principais Frentes e Entregas
                </h3>
                <ul className="space-y-2">
                  {bannerPolicy.highlights.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-stone-200 bg-stone-900/50 rounded-xl px-3.5 py-2.5 border border-stone-200/10"
                    >
                      <span
                        style={{ backgroundColor: bannerPolicy.accent }}
                        className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="px-6 py-4 bg-stone-950/60 border-t border-stone-200/10 flex items-center justify-between">
              <span className="text-xs text-stone-400">
                CPPS / DAPS • Secretaria Municipal de Saúde de Porto Alegre
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const nextIdx = (selectedBannerPolicyIndex + 1) % policies.length;
                    setSelectedBannerPolicyIndex(nextIdx);
                    focusRoom(nextIdx, false);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold transition"
                >
                  Próxima Política →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {modalPolicy && modalPhoto && selectedArtwork && (
        <div
          onClick={() => setSelectedArtwork(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#221b16]/95 border border-amber-300/25 rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-12 max-h-[90vh]"
          >
            <div className="md:col-span-7 bg-stone-950/90 flex flex-col items-center justify-center p-4 sm:p-6 min-h-[260px] relative">
              <img
                src={modalPhoto.imageUrl}
                alt={modalPhoto.title}
                className="max-h-[60vh] w-auto object-contain rounded-xl shadow-2xl border border-amber-200/20"
              />

              {modalPolicy.photos.length > 1 && (
                <div className="mt-4 flex items-center gap-3">
                  <button
                    onClick={() =>
                      setSelectedArtwork({
                        policyIndex: selectedArtwork.policyIndex,
                        photoIndex:
                          (selectedArtwork.photoIndex - 1 + modalPolicy.photos.length) %
                          modalPolicy.photos.length
                      })
                    }
                    className="px-3 py-1.5 rounded-xl bg-stone-800/90 hover:bg-stone-700 text-xs font-semibold text-stone-200 flex items-center gap-1 transition"
                  >
                    <ChevronLeft className="w-4 h-4" /> Anterior
                  </button>
                  <span className="text-xs text-stone-400 font-medium">
                    Foto {selectedArtwork.photoIndex + 1} de {modalPolicy.photos.length}
                  </span>
                  <button
                    onClick={() =>
                      setSelectedArtwork({
                        policyIndex: selectedArtwork.policyIndex,
                        photoIndex: (selectedArtwork.photoIndex + 1) % modalPolicy.photos.length
                      })
                    }
                    className="px-3 py-1.5 rounded-xl bg-stone-800/90 hover:bg-stone-700 text-xs font-semibold text-stone-200 flex items-center gap-1 transition"
                  >
                    Próxima <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="md:col-span-5 p-6 flex flex-col justify-between overflow-y-auto">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span
                    style={{ backgroundColor: modalPolicy.color }}
                    className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider text-stone-950"
                  >
                    {modalPolicy.number} • {modalPolicy.shortTitle}
                  </span>
                  <button
                    onClick={() => setSelectedArtwork(null)}
                    className="p-1.5 rounded-xl bg-stone-800/80 hover:bg-stone-700 text-stone-200 transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <h2 className="text-xl sm:text-2xl font-bold text-stone-100 mt-4 leading-snug font-serif">
                  {modalPhoto.title}
                </h2>

                <p className="text-xs text-stone-400 mt-1">{modalPhoto.date}</p>

                <div className="h-px bg-stone-200/15 my-4" />

                <p className="text-sm text-stone-200/90 leading-relaxed">
                  {modalPhoto.description}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-stone-200/10 flex items-center justify-between text-xs text-stone-400">
                <span>{modalPhoto.credits}</span>
                <span className="text-amber-300/80 font-medium">SUS Porto Alegre</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {videoModalOpen && (
        <div
          onClick={() => setVideoModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#221b16]/95 border border-amber-300/25 rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[92vh]"
          >
            <div className="px-6 py-4 border-b border-stone-200/15 flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                  Telão do Pátio Central • CPPS Porto Alegre
                </span>
                <h2 className="text-lg sm:text-xl font-bold text-stone-100 font-serif">
                  Síntese Audiovisual das 17 Políticas Públicas de Saúde
                </h2>
              </div>
              <button
                onClick={() => setVideoModalOpen(false)}
                className="p-2 rounded-xl bg-stone-800/80 hover:bg-stone-700 text-stone-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 bg-stone-950/80 flex flex-col items-center justify-center">
              {!hasActiveVideo ? (
                <canvas
                  ref={modalCanvasRef}
                  width={960}
                  height={500}
                  className="w-full max-h-[54vh] rounded-2xl border border-amber-300/20 shadow-2xl object-contain bg-stone-900"
                />
              ) : (
                <video
                  src={videoSrc}
                  controls
                  autoPlay
                  className="w-full max-h-[54vh] rounded-2xl border border-amber-300/20 shadow-2xl bg-black"
                />
              )}
            </div>

            <div className="px-6 py-4 bg-stone-950/50 border-t border-stone-200/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="cursor-pointer bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/30 text-amber-200 px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition">
                  <Film className="w-4 h-4" /> Carregar Vídeo (.mp4)
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    onChange={handleLoadCustomVideo}
                    className="hidden"
                  />
                </label>
                {hasActiveVideo && (
                  <button
                    onClick={() => setHasActiveVideo(false)}
                    className="bg-stone-800 hover:bg-stone-700 text-stone-200 px-3 py-2 rounded-xl text-xs font-semibold transition"
                  >
                    Ver Painel Institucional
                  </button>
                )}
              </div>

              <button
                onClick={() => {
                  setVideoModalOpen(false);
                  setTourStep(2);
                  setIsAutoTour(true);
                }}
                className="bg-amber-500 hover:bg-amber-400 text-stone-950 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-lg transition"
              >
                <Sparkles className="w-4 h-4" /> Iniciar Passeio pelas 17 Salas →
              </button>
            </div>
          </div>
        </div>
      )}

      {curatorModalOpen && (
        <div
          onClick={() => setCuratorModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#221b16]/95 border border-amber-300/25 rounded-3xl max-w-lg w-full p-6 shadow-2xl max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-200/15">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                  Curadoria CPPS
                </span>
                <h2 className="text-xl font-bold text-stone-100 font-serif">
                  Adicionar Fotografia na Sala
                </h2>
              </div>
              <button
                onClick={() => setCuratorModalOpen(false)}
                className="p-2 rounded-xl bg-stone-800/80 hover:bg-stone-700 text-stone-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddPhotoSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1">
                  1. Escolha a Política Pública
                </label>
                <select
                  value={formPolicyIdx}
                  onChange={(e) => setFormPolicyIdx(Number(e.target.value))}
                  className="w-full bg-stone-950/75 border border-stone-200/20 rounded-xl px-3.5 py-2.5 text-sm text-stone-100 focus:outline-none focus:border-amber-400"
                >
                  {policies.map((pol, idx) => (
                    <option key={pol.id} value={idx}>
                      {pol.number}. {pol.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1">
                  2. Arquivo de Imagem (Upload local ou URL)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (ev) => setFormFileDataUrl(ev.target?.result as string);
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="w-full text-xs text-stone-300 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-amber-500/20 file:text-amber-200 hover:file:bg-amber-500/30 bg-stone-950/50 border border-stone-200/15 rounded-xl p-1.5"
                />
                <input
                  type="url"
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  placeholder="Ou cole uma URL de imagem (https://...)"
                  className="mt-2 w-full bg-stone-950/75 border border-stone-200/20 rounded-xl px-3.5 py-2 text-xs text-stone-100 placeholder-stone-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1">
                  3. Título da Fotografia
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ex.: Roda de Cuidado na Atenção Primária"
                  className="w-full bg-stone-950/75 border border-stone-200/20 rounded-xl px-3.5 py-2 text-xs text-stone-100 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1">
                  4. Legenda / Descrição da Ação
                </label>
                <textarea
                  rows={3}
                  required
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Descreva o contexto da ação, participação comunitária, objetivos..."
                  className="w-full bg-stone-950/75 border border-stone-200/20 rounded-xl px-3.5 py-2 text-xs text-stone-100 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1">
                  5. Créditos / Autoria
                </label>
                <input
                  type="text"
                  value={formCredits}
                  onChange={(e) => setFormCredits(e.target.value)}
                  placeholder="Ex.: Acervo CPPS / SMS Porto Alegre"
                  className="w-full bg-stone-950/75 border border-stone-200/20 rounded-xl px-3.5 py-2 text-xs text-stone-100 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setCuratorModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-stone-300 hover:bg-stone-800 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-stone-950 shadow-lg transition"
                >
                  Pendurar na Parede 3D
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="fixed top-20 right-4 z-50 bg-[#221b16]/95 border border-emerald-400/40 text-emerald-200 px-4 py-2.5 rounded-xl text-xs font-semibold shadow-2xl">
          {toastMessage}
        </div>
      )}
    </div>
  );
}