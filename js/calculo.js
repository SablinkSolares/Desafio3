// Initialize charts
const decayCtx = document.getElementById('decayChart').getContext('2d');
const coolingCtx = document.getElementById('coolingChart').getContext('2d');

const decayChart = new Chart(decayCtx, {
    type: 'line',
    data: {
        labels: [],
        datasets: [{
            label: 'Cantidad de Carbono-14',
            data: [],
            borderColor: '#3498db',
            tension: 0.1,
            fill: true
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
            y: {
                beginAtZero: true,
                max: 1
            }
        }
    }
});

const coolingChart = new Chart(coolingCtx, {
    type: 'line',
    data: {
        labels: [],
        datasets: [{
            label: 'Temperatura del cuerpo (°F)',
            data: [],
            borderColor: '#e74c3c',
            tension: 0.1,
            fill: true
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false
    }
});

// Solve decay problem
function solveDecayProblem() {
    const halfLife = parseFloat(document.getElementById('halfLife').value);
    const remainingFraction = parseFloat(document.getElementById('remainingFraction').value) / 100;

    // Calculate decay constant k
    const k = -Math.log(2) / halfLife;

    // Calculate time t
    const t = Math.log(remainingFraction) / k;

    // Calculate error propagation
    const deltaRemaining = 0.01 / 100; // Tolerance of 0.01% for remaining fraction
    const deltaHalfLife = 0.01; // Tolerance of 0.01 years for half-life

    // Partial derivatives for error propagation
    const dt_dh = (Math.log(remainingFraction) * halfLife) / (Math.log(2) * Math.pow(halfLife, 2));
    const dt_df = 1 / (k * remainingFraction);

    // Calculate error
    const error = Math.sqrt(Math.pow(dt_dh * deltaHalfLife, 2) + Math.pow(dt_df * deltaRemaining, 2));

    // Display results
    const resultDiv = document.getElementById('decayResult');
    resultDiv.innerHTML = `
                <h3>Resultados:</h3>
                <p>Constante de decaimiento (k): ${k.toExponential(6)}</p>
                <p>Edad estimada: <strong>${Math.round(t)} años</strong></p>
            `;
    resultDiv.style.display = 'block';

    // Display error information
    const errorDiv = document.getElementById('decayErrorInfo');
    errorDiv.innerHTML = `
                <h3>Propagación de Error:</h3>
                <p>Error estimado: ±${error.toFixed(2)} años</p>
                <p>Rango de edad: ${Math.round(t - error)} - ${Math.round(t + error)} años</p>
                <p>La tolerancia de error aplicada es 0.01</p>
            `;
    errorDiv.style.display = 'block';

    // Update chart
    updateDecayChart(k, t);

    // Update visualization
    updateDecayVisualization(remainingFraction);
}

// Solve cooling problem
function solveCoolingProblem() {
    const initialTemp = parseFloat(document.getElementById('initialTemp').value);
    const roomTemp = parseFloat(document.getElementById('roomTemp').value);
    const firstTemp = parseFloat(document.getElementById('firstTemp').value);
    const secondTemp = parseFloat(document.getElementById('secondTemp').value);
    const timeBetween = parseFloat(document.getElementById('timeBetween').value) / 60; // Convert to hours

    // Calculate constant k using the two measurements
    const k = -Math.log((secondTemp - roomTemp) / (firstTemp - roomTemp)) / timeBetween;

    // Calculate time since death
    const timeSinceDeath = -Math.log((firstTemp - roomTemp) / (initialTemp - roomTemp)) / k;

    // Convert time to hours and minutes
    const totalHours = timeSinceDeath;
    const hours = Math.floor(totalHours);
    const minutes = Math.round((totalHours - hours) * 60);

    // Calculate time of death
    const measurementTime = new Date();
    measurementTime.setHours(21, 18, 0, 0); // 9:18 PM
    const timeOfDeath = new Date(measurementTime.getTime() - (totalHours * 60 * 60 * 1000));

    // Error propagation
    const deltaT = 0.01; // Tolerance of 0.01°F

    // Partial derivatives (simplified)
    const dk_dT1 = 1 / (timeBetween * (firstTemp - roomTemp));
    const dk_dT2 = -1 / (timeBetween * (secondTemp - roomTemp));
    const dk_dTr = (1 / (timeBetween)) * (1 / (firstTemp - roomTemp) - 1 / (secondTemp - roomTemp));

    const errorK = Math.sqrt(
        Math.pow(dk_dT1 * deltaT, 2) +
        Math.pow(dk_dT2 * deltaT, 2) +
        Math.pow(dk_dTr * deltaT, 2)
    );

    const dtdt_k = timeSinceDeath / k;
    const dtdt_T0 = 1 / (k * (initialTemp - roomTemp));
    const dtdt_T1 = -1 / (k * (firstTemp - roomTemp));
    const dtdt_Tr = (1 / k) * (1 / (firstTemp - roomTemp) - 1 / (initialTemp - roomTemp));

    const errorTime = Math.sqrt(
        Math.pow(dtdt_k * errorK, 2) +
        Math.pow(dtdt_T0 * deltaT, 2) +
        Math.pow(dtdt_T1 * deltaT, 2) +
        Math.pow(dtdt_Tr * deltaT, 2)
    );

    // Display results
    const resultDiv = document.getElementById('coolingResult');
    resultDiv.innerHTML = `
                <h3>Resultados:</h3>
                <p>Constante de enfriamiento (k): ${k.toFixed(6)}</p>
                <p>Tiempo desde la muerte: ${hours} horas y ${minutes} minutos</p>
                <p>Hora de la muerte: <strong>${formatTime(timeOfDeath)}</strong></p>
            `;
    resultDiv.style.display = 'block';

    // Display error information
    const errorDiv = document.getElementById('coolingErrorInfo');
    errorDiv.innerHTML = `
                <h3>Propagación de Error:</h3>
                <p>Error estimado en tiempo: ±${(errorTime * 60).toFixed(2)} minutos</p>
                <p>La tolerancia de error aplicada es 0.01°F</p>
            `;
    errorDiv.style.display = 'block';

    // Update chart
    updateCoolingChart(initialTemp, roomTemp, k, timeSinceDeath);

    // Update visualization
    updateCoolingVisualization(firstTemp, roomTemp, initialTemp);
}

// Format time for display
function formatTime(date) {
    let hours = date.getHours();
    let minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    minutes = minutes < 10 ? '0' + minutes : minutes;
    return `${hours}:${minutes} ${ampm}`;
}

// Update decay chart
function updateDecayChart(k, maxTime) {
    const labels = [];
    const data = [];

    for (let t = 0; t <= maxTime * 1.2; t += maxTime / 20) {
        labels.push(Math.round(t));
        data.push(Math.exp(k * t));
    }

    decayChart.data.labels = labels;
    decayChart.data.datasets[0].data = data;
    decayChart.update();
}

// Update cooling chart
function updateCoolingChart(initialTemp, roomTemp, k, maxTime) {
    const labels = [];
    const data = [];

    for (let t = 0; t <= maxTime * 1.2; t += maxTime / 20) {
        labels.push(Math.round(t * 60) + ' min');
        data.push(roomTemp + (initialTemp - roomTemp) * Math.exp(-k * t));
    }

    coolingChart.data.labels = labels;
    coolingChart.data.datasets[0].data = data;
    coolingChart.update();
}

// Update decay visualization
function updateDecayVisualization(remainingFraction) {
    const animationDiv = document.getElementById('decayAnimation');
    const percentage = Math.round(remainingFraction * 100);

    animationDiv.innerHTML = `
                <div style="text-align: center; padding-top: 30px;">
                    <div style="font-size: 24px; font-weight: bold; color: #2c3e50; margin-bottom: 20px;">
                        ${percentage}% de Carbono-14 restante
                    </div>
                    <div style="width: 80%; height: 30px; background: #ecf0f1; border-radius: 15px; margin: 0 auto; position: relative;">
                        <div style="width: ${percentage}%; height: 100%; background: #3498db; border-radius: 15px; transition: width 1s ease;"></div>
                    </div>
                    <div style="margin-top: 20px; color: #7f8c8d;">
                        <div style="display: inline-block; width: 20px; height: 20px; background: #3498db; border-radius: 50%; margin-right: 10px;"></div>
                        <span>Átomos de Carbono-14 restantes</span>
                    </div>
                </div>
            `;
}

// Update cooling visualization
function updateCoolingVisualization(currentTemp, roomTemp, initialTemp) {
    const animationDiv = document.getElementById('coolingAnimation');
    const percentage = Math.round(((currentTemp - roomTemp) / (initialTemp - roomTemp)) * 100);

    animationDiv.innerHTML = `
                <div style="text-align: center; padding-top: 10px;">
                    <div style="font-size: 24px; font-weight: bold; color: #2c3e50; margin-bottom: 20px;">
                        ${currentTemp}°F (${percentage}% de temperatura inicial)
                    </div>
                    <div style="width: 60px; height: 180px; background: #e0e0e0; border-radius: 30px; margin: 0 auto; position: relative; overflow: hidden; border: 2px solid #ccc;">
                        <div style="position: absolute; bottom: 0; width: 100%; height: ${percentage}%; background: linear-gradient(to top, #e74c3c, #ff6b6b); border-radius: 30px 30px 0 0; transition: height 1s ease;"></div>
                    </div>
                    <div style="margin-top: 20px; color: #7f8c8d;">
                        <div style="display: inline-block; width: 20px; height: 20px; background: #e74c3c; border-radius: 50%; margin-right: 10px;"></div>
                        <span>Temperatura corporal actual</span>
                    </div>
                </div>
            `;
}

// Initialize visualizations on page load
window.onload = function () {
    updateDecayVisualization(0.7745);
    updateCoolingVisualization(79.5, 69, 98.6);
};