let callCount = 1;
let callState = 'incoming';

function nextStep(stepId) {
    document.querySelectorAll('.card').forEach(card => {
        card.classList.remove('active');
        card.classList.add('hidden');
    });

    const nextCard = document.getElementById(stepId);
    nextCard.classList.remove('hidden');
    nextCard.classList.add('active');
}

function handleCallSwipe(slider) {
    if (Number(slider.value) <= 0) {
        answerCall();
    }
}

function resetCallSwipe(slider) {
    if (callState === 'incoming' && Number(slider.value) > 0) {
        slider.value = 100;
    }
}

function answerCall() {
    if (callState !== 'incoming') {
        return;
    }

    document.getElementById('answer-panel').classList.add('hidden');
    const stage = document.getElementById('call-stage');
    const subtitle = document.getElementById('call-subtitle');

    if (callCount === 1) {
        callState = 'first-connected';
        stage.textContent = 'Verbunden';
        subtitle.textContent = '„Heidi? Ich wollte dir nur kurz was sagen …“';

        window.setTimeout(() => {
            callState = 'first-ended';
            stage.textContent = 'Aufgelegt';
            subtitle.textContent = 'Der Anruf wurde beendet.';
        }, 1400);

        window.setTimeout(() => {
            callCount = 2;
            callState = 'incoming';
            stage.textContent = 'Eingehender Anruf · Rückruf';
            subtitle.textContent = 'ruft dich erneut an';
            const slider = document.getElementById('call-slider');
            slider.value = 100;
            document.getElementById('answer-panel').classList.remove('hidden');
        }, 3000);
        return;
    }

    nextStep('step-1');
}

function wrongAnswer(messageId) {
    document.getElementById(messageId).classList.remove('hidden');
}

function finishWeightTask() {
    nextStep('step-2');
}

function finishQuiz() {
    nextStep('step-name');
}

function checkInput() {
    const name = document.getElementById('omaName').value.trim();
    document.getElementById('btn-name').disabled = name.length === 0;
}

function saveName(event) {
    event.preventDefault();
    const name = document.getElementById('omaName').value.trim();
    if (!name) {
        document.getElementById('omaName').focus();
        return;
    }

    document.getElementById('cert-name').textContent = name;
    document.getElementById('date').textContent = new Date().toLocaleDateString('de-DE');
    nextStep('step-cert');
}
