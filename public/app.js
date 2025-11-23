(function () {
  const STEPS_PER_BLOCK = 5;
  const STORAGE_KEY = 'pilar-musica-progress';

  let TRACKS = {};

  async function loadTracks() {
    try {
      const response = await fetch('/api/tracks');
      if (!response.ok) {
        throw new Error('Falha ao carregar trilhas');
      }
      TRACKS = await response.json();
      return true;
    } catch (err) {
      console.error('Erro ao carregar trilhas:', err);
      return false;
    }
  }

  let state = {
    currentInstrument: 'guitarra',
    progress: loadProgress(),
    currentLesson: null,
  };

  const TEACHERS = {
    guitarra: {
      name: 'Tom',
      avatar: 'images/Tom.png',
      alt: 'Tom - Professor de guitarra',
      intro: 'Oi, eu sou o Tom. Comece estudando algumas aulas, e depois peça recomendações para eu te guiar nos próximos módulos.',
    },
    baixo: {
      name: 'Doris',
      avatar: 'images/Doris.png',
      alt: 'Doris - Professora de baixo',
      intro: 'Oi, eu sou a Doris. Comece estudando algumas aulas, e depois peça recomendações para eu te guiar nos próximos módulos.',
    },
    bateria: {
      name: 'Harmony',
      avatar: 'images/Harmony.png',
      alt: 'Harmony - Professora de bateria',
      intro: 'Oi, eu sou a Harmony. Comece estudando algumas aulas, e depois peça recomendações para eu te guiar nos próximos módulos.',
    },
  };

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed === 'object' && parsed !== null) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Não foi possível carregar o progresso salvo:', e);
    }
    return {};
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    } catch (e) {
      console.warn('Não foi possível salvar o progresso:', e);
    }
  }

  function getInstrumentProgress(instrument) {
    const prog = state.progress[instrument];
    if (!prog) {
      state.progress[instrument] = {
        completed: [],
        modulesUnlocked: 1,
      };
      saveProgress();
    }
    return state.progress[instrument];
  }

  function getAllSteps(instrument) {
    return TRACKS[instrument] || [];
  }

  function setCurrentInstrument(instrument) {
    if (!TRACKS[instrument]) return;
    state.currentInstrument = instrument;

    // Atualizar tema visual
    document.body.classList.remove('theme-guitarra', 'theme-baixo', 'theme-bateria');
    document.body.classList.add(`theme-${instrument}`);

    renderInstrumentButtons();
    renderTrack();
    updateTeacherForInstrument(instrument);
  }

  function updateTeacherForInstrument(instrument) {
    const teacherInfo = TEACHERS[instrument];
    const avatarImg = document.getElementById('teacher-avatar-image');
    const nameEl = document.getElementById('teacher-name');

    if (!teacherInfo || !avatarImg || !nameEl) {
      return;
    }

    avatarImg.src = teacherInfo.avatar;
    avatarImg.alt = teacherInfo.alt;
    nameEl.textContent = teacherInfo.name;
    setTeacherIntroMessage(instrument);
  }

  function setTeacherIntroMessage(instrument) {
    const teacherInfo = TEACHERS[instrument];
    const container = document.getElementById('gemini-messages');

    if (!teacherInfo || !container) {
      return;
    }

    container.innerHTML = '';

    const bubble = document.createElement('div');
    bubble.className = 'speech-bubble speech-bubble--teacher speech-bubble--hint';
    bubble.textContent = teacherInfo.intro;

    container.appendChild(bubble);
    container.scrollTop = container.scrollHeight;
  }

  function renderInstrumentButtons() {
    const buttons = document.querySelectorAll('.instrument-btn');
    buttons.forEach((btn) => {
      const inst = btn.getAttribute('data-instrument');
      btn.classList.toggle('active', inst === state.currentInstrument);
    });
  }

  function renderTrack() {
    const trackTitleEl = document.getElementById('track-title');
    const trackProgressEl = document.getElementById('track-progress');
    const modulesListEl = document.getElementById('modules-list');
    const generateMoreWrapper = document.getElementById('generate-more-wrapper');
    const generateMoreBtn = document.getElementById('generate-more-btn');

    const instrument = state.currentInstrument;
    const steps = getAllSteps(instrument);
    const prog = getInstrumentProgress(instrument);
    const completed = Array.isArray(prog.completed) ? prog.completed : [];
    const completedSet = new Set(completed);

    const completedCount = completed.length;
    const total = steps.length;
    const totalModules = Math.max(1, Math.ceil(total / STEPS_PER_BLOCK));

    if (typeof prog.modulesUnlocked !== 'number' || prog.modulesUnlocked < 1) {
      prog.modulesUnlocked = 1;
    }
    if (prog.modulesUnlocked > totalModules) {
      prog.modulesUnlocked = totalModules;
    }

    const unlockedCount = Math.min(prog.modulesUnlocked * STEPS_PER_BLOCK, total);

    const instrumentLabel = instrument.charAt(0).toUpperCase() + instrument.slice(1);
    trackTitleEl.textContent = `Trilha - ${instrumentLabel}`;
    trackProgressEl.textContent = `${completedCount} de ${total} tópicos concluídos`;

    if (!modulesListEl) return;
    modulesListEl.innerHTML = '';

    // Renderizar cada módulo
    for (let i = 0; i < totalModules; i++) {
      const startIdx = i * STEPS_PER_BLOCK;
      const endIdx = Math.min(startIdx + STEPS_PER_BLOCK, total);
      const moduleSteps = steps.slice(startIdx, endIdx);

      const moduleCompletedCount = moduleSteps.filter(s => completedSet.has(s.id)).length;
      const isModuleCompleted = moduleCompletedCount === moduleSteps.length;
      const isLocked = i >= prog.modulesUnlocked;

      // Criar <details> para o módulo
      const detailsEl = document.createElement('details');
      detailsEl.className = 'module';
      if (isModuleCompleted) detailsEl.classList.add('completed');
      if (isLocked) detailsEl.classList.add('locked');

      // Estado inicial: concluídos começam fechados, liberados abertos, bloqueados fechados
      if (!isModuleCompleted && !isLocked) {
        detailsEl.open = true;
      }

      // Summary
      const summaryEl = document.createElement('summary');
      let icon = '';
      if (isLocked) {
        icon = '🔒 ';
      } else if (isModuleCompleted) {
        icon = '✅ ';
      } else {
        icon = '📚 ';
      }
      summaryEl.textContent = `${icon}Módulo ${i + 1} (${moduleCompletedCount}/${moduleSteps.length} concluídas)`;
      if (isLocked) {
        summaryEl.textContent += ' (bloqueado)';
      }
      detailsEl.appendChild(summaryEl);

      // Conteúdo do módulo
      const contentEl = document.createElement('div');
      contentEl.className = 'module-content';

      const stepsListEl = document.createElement('ol');
      stepsListEl.className = 'steps-list module steps-list';

      moduleSteps.forEach(step => {
        const li = document.createElement('li');
        li.className = 'step';
        const isCompleted = completedSet.has(step.id);
        const isStepLocked = isLocked;

        const input = document.createElement('input');
        input.type = 'checkbox';
        input.id = step.id;
        input.checked = isCompleted;
        input.disabled = isStepLocked;

        const label = document.createElement('label');
        label.htmlFor = step.id;
        label.textContent = step.title;
        label.style.cursor = 'pointer';
        label.addEventListener('click', (e) => {
          if (!isStepLocked) {
            openLessonPanel(step);
          }
        });

        li.appendChild(input);
        li.appendChild(label);
        stepsListEl.appendChild(li);

        input.addEventListener('change', () => handleStepToggle(step.id, input.checked));
      });

      contentEl.appendChild(stepsListEl);
      detailsEl.appendChild(contentEl);
      modulesListEl.appendChild(detailsEl);
    }

    // Mostrar botão "+ Gerar mais aulas" se o último módulo liberado estiver concluído
    const showGenerateMore = prog.modulesUnlocked >= totalModules && completedCount >= prog.modulesUnlocked * STEPS_PER_BLOCK;
    if (generateMoreWrapper && generateMoreBtn) {
      generateMoreWrapper.hidden = !showGenerateMore;
      generateMoreBtn.disabled = false;
    }

    updateGeminiSection(completedCount);
  }

  function handleStepToggle(stepId, checked) {
    const instrument = state.currentInstrument;
    const prog = getInstrumentProgress(instrument);
    const set = new Set(Array.isArray(prog.completed) ? prog.completed : []);

    if (checked) {
      set.add(stepId);
    } else {
      set.delete(stepId);
    }

    prog.completed = Array.from(set);

    // Verificar se concluiu algum módulo e liberar o próximo
    const allSteps = getAllSteps(instrument);
    const completedCount = prog.completed.length;
    const totalModules = Math.ceil(allSteps.length / STEPS_PER_BLOCK);
    
    // Calcular quantos módulos deveriam estar liberados baseado no número de aulas concluídas
    const modulesShouldBeUnlocked = Math.min(Math.floor(completedCount / STEPS_PER_BLOCK) + 1, totalModules);
    
    if (modulesShouldBeUnlocked > prog.modulesUnlocked) {
      prog.modulesUnlocked = modulesShouldBeUnlocked;
    }

    saveProgress();
    renderTrack();
  }

  function handleStepClick(step) {
    openLessonPanel(step);
  }

  function openLessonPanel(step) {
    const panel = document.getElementById('lesson-panel');
    if (!panel) {
      return;
    }

    const instrument = state.currentInstrument;
    const steps = TRACKS[instrument] || [];
    const prog = getInstrumentProgress(instrument);
    const completedIds = Array.isArray(prog.completed) ? prog.completed : [];
    const total = steps.length;
    const totalModules = Math.max(1, Math.ceil(total / STEPS_PER_BLOCK));
    const index = steps.findIndex((s) => s.id === step.id);

    if (typeof prog.modulesUnlocked !== 'number' || prog.modulesUnlocked < 1) {
      prog.modulesUnlocked = 1;
    }
    if (prog.modulesUnlocked > totalModules) {
      prog.modulesUnlocked = totalModules;
    }

    const unlockedCount = Math.min(prog.modulesUnlocked * STEPS_PER_BLOCK, total);
    const isUnlocked = index > -1 && index < unlockedCount;
    const isCompleted = completedIds.includes(step.id);

    state.currentLesson = { instrument, id: step.id };

    const titleEl = document.getElementById('lesson-panel-title');
    const metaEl = document.getElementById('lesson-panel-meta');
    const extraEl = document.getElementById('lesson-panel-extra');
    const statusEl = document.getElementById('lesson-panel-status');
    const videoEl = document.getElementById('lesson-panel-video');
    const completeBtn = document.getElementById('lesson-panel-complete');

    if (titleEl) {
      titleEl.textContent = step.title;
    }
    if (metaEl) {
      metaEl.textContent = step.meta;
    }
    if (extraEl) {
      extraEl.textContent = step.extra;
    }

    if (statusEl) {
      if (!isUnlocked) {
        statusEl.textContent = 'Este módulo ainda está bloqueado. Conclua as aulas anteriores para liberar.';
      } else if (isCompleted) {
        statusEl.textContent = 'Status: concluído.';
      } else {
        statusEl.textContent = 'Status: em andamento.';
      }
    }

    if (videoEl) {
      if (step.link) {
        const linkUrl = step.link;
        const isVideo = linkUrl.includes('youtube.com') || linkUrl.includes('youtu.be');
        const linkText = isVideo ? 'Assistir Vídeo Aula' : 'Acessar Conteúdo';

        videoEl.innerHTML = `
          <p style="margin-bottom: 0.5rem;"><strong>Conteúdo Recomendado:</strong></p>
          <a href="${linkUrl}" target="_blank" rel="noopener noreferrer" class="secondary-btn" style="text-decoration: none; display: inline-flex; align-items: center; gap: 8px; width: fit-content;">
            ${isVideo ? ' ' : '🔗 '} ${linkText}
          </a>
        `;
      } else {
        const suggestion = `Sugestão: pesquise por "${step.title}" no YouTube para encontrar vídeos sobre este tema.`;
        videoEl.textContent = suggestion;
      }
    }

    if (completeBtn) {
      completeBtn.disabled = !isUnlocked;
    }

    panel.classList.add('is-open');
    panel.setAttribute('aria-hidden', 'false');
  }

  function closeLessonPanel() {
    const panel = document.getElementById('lesson-panel');
    if (!panel) {
      return;
    }
    panel.classList.remove('is-open');
    panel.setAttribute('aria-hidden', 'true');
  }

  function handleLessonCompleteClick() {
    const current = state.currentLesson;
    if (!current) {
      return;
    }

    const prog = getInstrumentProgress(current.instrument);
    const set = new Set(Array.isArray(prog.completed) ? prog.completed : []);
    set.add(current.id);
    prog.completed = Array.from(set);
    saveProgress();
    renderTrack();
    closeLessonPanel();
  }

  async function requestGenerateMoreTopics() {
    const button = document.getElementById('generate-more-btn');
    const loadingEl = document.getElementById('generate-more-loading');
    const errorEl = document.getElementById('generate-more-error');

    const instrument = state.currentInstrument;
    const existingTopics = getAllSteps(instrument);

    if (!button || !loadingEl || !errorEl) {
      return;
    }

    button.disabled = true;
    loadingEl.hidden = false;
    errorEl.hidden = true;

    try {
      const response = await fetch('/api/generate-topics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instrument,
          existingTopics,
          count: 5,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        const message = data && data.error ? data.error : 'Falha ao gerar novos tópicos.';
        throw new Error(message);
      }

      // Recarregar as trilhas do JSON para incluir os novos tópicos
      await loadTracks();
      renderTrack();
    } catch (err) {
      console.error('Erro ao gerar tópicos:', err);
      errorEl.textContent = err.message || 'Erro ao conectar com o servidor.';
      errorEl.hidden = false;
    } finally {
      loadingEl.hidden = true;
      button.disabled = false;
    }
  }

  function resetGeneratedTopics() {
    const instrument = state.currentInstrument;
    const prog = getInstrumentProgress(instrument);
    prog.generatedTopics = [];
    saveProgress();
    renderTrack();
  }

  function updateGeminiSection(completedCount) {
    const statusEl = document.getElementById('gemini-status');
    const buttonEl = document.getElementById('gemini-button');

    if (completedCount < 5) {
      statusEl.textContent = 'Conclua pelo menos 5 tópicos neste instrumento para liberar recomendações personalizadas.';
      buttonEl.disabled = true;
    } else {
      statusEl.textContent = 'Você já concluiu uma boa base. Peça recomendações para aprofundar seus estudos!';
      buttonEl.disabled = false;
    }
  }

  function maybeUnlockNextModule(instrument) {
    const steps = TRACKS[instrument] || [];
    const prog = getInstrumentProgress(instrument);
    const total = steps.length;

    if (total === 0) {
      return;
    }

    const totalModules = Math.max(1, Math.ceil(total / STEPS_PER_BLOCK));
    const completedIds = Array.isArray(prog.completed) ? prog.completed : [];
    const completedCount = completedIds.length;
    const fullModulesCompleted = Math.floor(completedCount / STEPS_PER_BLOCK);

    if (typeof prog.modulesUnlocked !== 'number' || prog.modulesUnlocked < 1) {
      prog.modulesUnlocked = 1;
    }

    if (prog.modulesUnlocked < totalModules && fullModulesCompleted >= prog.modulesUnlocked) {
      prog.modulesUnlocked += 1;
      saveProgress();
      renderTrack();
    }
  }

  function appendMessageBubble(type, text) {
    const container = document.getElementById('gemini-messages');
    if (!container || !text) {
      return;
    }

    const bubble = document.createElement('div');
    bubble.className = 'speech-bubble';

    if (type === 'teacher') {
      bubble.classList.add('speech-bubble--teacher');
    } else if (type === 'user') {
      bubble.classList.add('speech-bubble--user');
    }

    bubble.textContent = text;
    container.appendChild(bubble);

    if (type === 'teacher') {
      // Garantir que o início da resposta do professor fique visível
      container.scrollTop = bubble.offsetTop;
    } else {
      // Para mensagens do usuário, manter o comportamento de rolar até o fim
      container.scrollTop = container.scrollHeight;
    }
  }

  async function requestGeminiRecommendations() {
    const button = document.getElementById('gemini-button');
    const textarea = document.getElementById('gemini-question');
    const loadingEl = document.getElementById('gemini-loading');
    const errorEl = document.getElementById('gemini-error');
    const resultEl = document.getElementById('gemini-result');

    const instrument = state.currentInstrument;
    const steps = TRACKS[instrument] || [];
    const prog = getInstrumentProgress(instrument);
    const completedIds = Array.isArray(prog.completed) ? prog.completed : [];

    if (completedIds.length < 5) {
      return;
    }

    const completedTopics = steps
      .filter((s) => completedIds.includes(s.id))
      .map((s) => s.title);

    const question = textarea.value || '';
    const trimmedQuestion = question.trim();

    if (trimmedQuestion) {
      appendMessageBubble('user', trimmedQuestion);
    }

    button.disabled = true;
    loadingEl.hidden = false;
    errorEl.hidden = true;
    resultEl.hidden = true;

    try {
      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          instrument,
          completedTopics,
          question,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        const message = data && data.error ? data.error : 'Falha ao obter recomendações.';
        throw new Error(message);
      }

      const answerText = data.answer || '';
      if (answerText) {
        appendMessageBubble('teacher', answerText);
      }

      maybeUnlockNextModule(instrument);
    } catch (err) {
      console.error('Erro ao chamar /api/gemini:', err);
      errorEl.textContent = err.message || 'Erro ao conectar com o servidor.';
      errorEl.hidden = false;
    } finally {
      loadingEl.hidden = true;
      button.disabled = false;
    }
  }

  async function init() {
    // Carregar trilhas do JSON primeiro
    const tracksLoaded = await loadTracks();
    if (!tracksLoaded) {
      console.error('Não foi possível carregar as trilhas. Verifique o servidor.');
      return;
    }

    const buttons = document.querySelectorAll('.instrument-btn');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const inst = btn.getAttribute('data-instrument');
        setCurrentInstrument(inst);
      });
    });

    const geminiBtn = document.getElementById('gemini-button');
    geminiBtn.addEventListener('click', requestGeminiRecommendations);

    const panelClose = document.getElementById('lesson-panel-close');
    const panelBackdrop = document.querySelector('.lesson-panel__backdrop');
    const panelComplete = document.getElementById('lesson-panel-complete');

    if (panelClose) {
      panelClose.addEventListener('click', closeLessonPanel);
    }
    if (panelBackdrop) {
      panelBackdrop.addEventListener('click', closeLessonPanel);
    }
    if (panelComplete) {
      panelComplete.addEventListener('click', handleLessonCompleteClick);
    }

    const generateMoreBtn = document.getElementById('generate-more-btn');
    if (generateMoreBtn) {
      generateMoreBtn.addEventListener('click', requestGenerateMoreTopics);
    }

    // Inicializar com o instrumento padrão e aplicar tema
    setCurrentInstrument(state.currentInstrument);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
