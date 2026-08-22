const botLevels = {
  "1":[500,600],
  "2":[420,500],
  "3":[340,420],
  "4":[270,340],
  "5":[200,270],
  "F1":[180,220]
};

let selectedLevel = null;
let playerScore = 0;
let botScore = 0;
let round = 0;
let state = "idle";
let goTime = 0;
let waitTimer = null;
let botTimer = null;
let sequenceTimers = [];
let botReaction = 0;
let botFinished = false;

const reactionArea = document.getElementById("reactionArea");
const mainText = document.getElementById("mainText");
const subText = document.getElementById("subText");
const startButton = document.getElementById("startButton");
const playerScoreText = document.getElementById("playerScore");
const botScoreText = document.getElementById("botScore");
const roundText = document.getElementById("round");
const playerTimeText = document.getElementById("playerTime");
const botTimeText = document.getElementById("botTime");
const selectedLevelText = document.getElementById("selectedLevelText");
const levelButtons = document.querySelectorAll(".level");
const f1Lights = document.getElementById("f1Lights");
const lightDots = [...f1Lights.querySelectorAll("span")];

levelButtons.forEach(button => {
  button.addEventListener("click", () => {
    if(state !== "idle" && state !== "matchover") return;

    selectedLevel = button.dataset.level;
    levelButtons.forEach(b => b.classList.remove("selected"));
    button.classList.add("selected");

    selectedLevelText.textContent =
      selectedLevel === "F1"
        ? "選択中：LEVEL F1（約200ms）"
        : "選択中：LEVEL " + selectedLevel;

    hideLights();
    mainText.textContent = "LEVEL " + selectedLevel;
    subText.textContent = "START MATCH を押してください";
    startButton.disabled = false;
  });
});

startButton.addEventListener("click", startMatch);
reactionArea.addEventListener("click", playerClick);

function startMatch(){
  if(selectedLevel === null) return;

  clearTimers();
  playerScore = 0;
  botScore = 0;
  round = 0;
  updateScore();

  levelButtons.forEach(b => b.disabled = true);
  startButton.disabled = true;
  reactionArea.disabled = false;
  nextRound();
}

function nextRound(){
  if(playerScore === 3 || botScore === 3 || round >= 5){
    endMatch();
    return;
  }

  round++;
  updateScore();
  playerTimeText.textContent = "---";
  botTimeText.textContent = "---";
  botFinished = false;

  if(selectedLevel === "F1"){
    startF1Sequence();
  }else{
    startNormalSequence();
  }
}

function startNormalSequence(){
  hideLights();
  state = "waiting";
  reactionArea.className = "reaction-area ready";
  mainText.textContent = "READY";
  subText.textContent = "まだ押さないでください";

  const wait = randomBetween(1500,4000);

  waitTimer = setTimeout(() => {
    beginReaction();
  },wait);
}

function startF1Sequence(){
  clearTimers();
  state = "waiting";
  reactionArea.className = "reaction-area";
  f1Lights.classList.remove("hidden");
  lightDots.forEach(dot => dot.classList.remove("on"));
  mainText.textContent = "LIGHTS";
  subText.textContent = "消灯まで待ってください";

  for(let i=0;i<5;i++){
    const timer = setTimeout(() => {
      lightDots[i].classList.add("on");
    }, i * 700);
    sequenceTimers.push(timer);
  }

  const lightsOutDelay = 5 * 700 + randomBetween(700,2200);
  const outTimer = setTimeout(() => {
    lightDots.forEach(dot => dot.classList.remove("on"));
    beginReaction(true);
  },lightsOutDelay);

  sequenceTimers.push(outTimer);
}

function beginReaction(isF1=false){
  state = "go";
  goTime = performance.now();
  botFinished = false;

  if(isF1){
    reactionArea.className = "reaction-area";
    mainText.textContent = "GO!";
    subText.textContent = "LIGHTS OUT!";
  }else{
    reactionArea.className = "reaction-area go";
    mainText.textContent = "GO!";
    subText.textContent = "CLICK!";
  }

  const [min,max] = botLevels[selectedLevel];
  botReaction = Math.round(randomBetween(min,max));

  botTimer = setTimeout(() => {
    if(state === "go"){
      botFinished = true;
    }
  },botReaction);
}

function playerClick(){
  if(state === "waiting"){
    clearTimers();
    state = "result";
    botScore++;

    reactionArea.className = "reaction-area lose";
    mainText.textContent = "TOO EARLY!";
    subText.textContent =
      selectedLevel === "F1" ? "フライングスタート" : "フライングでBOTの勝ち";

    playerTimeText.textContent = "FOUL";
    botTimeText.textContent = "---";
    updateScore();

    setTimeout(nextRound,1400);
    return;
  }

  if(state !== "go") return;

  const playerReaction = Math.round(performance.now() - goTime);
  clearTimeout(botTimer);

  playerTimeText.textContent = playerReaction;
  botTimeText.textContent = botReaction;

  if(!botFinished && playerReaction < botReaction){
    state = "result";
    playerScore++;
    reactionArea.className = "reaction-area win";
    mainText.textContent = "YOU WIN!";
    subText.textContent = playerReaction + " ms vs " + botReaction + " ms";
  }else{
    state = "result";
    botScore++;
    reactionArea.className = "reaction-area lose";
    mainText.textContent = "BOT WINS";
    subText.textContent = "YOU " + playerReaction + " ms  /  BOT " + botReaction + " ms";
  }

  updateScore();
  setTimeout(nextRound,1400);
}

function endMatch(){
  state = "matchover";
  clearTimers();
  hideLights();
  reactionArea.disabled = true;
  reactionArea.className =
    playerScore > botScore ? "reaction-area win" : "reaction-area lose";

  mainText.textContent =
    playerScore > botScore ? "YOU BEAT THE BOT!" : "BOT WINS THE MATCH";

  subText.textContent =
    "LEVEL " + selectedLevel + "  " + playerScore + " - " + botScore;

  startButton.disabled = false;
  startButton.textContent = "PLAY AGAIN";
  levelButtons.forEach(b => b.disabled = false);
}

function updateScore(){
  playerScoreText.textContent = playerScore;
  botScoreText.textContent = botScore;
  roundText.textContent = round;
}

function hideLights(){
  f1Lights.classList.add("hidden");
  lightDots.forEach(dot => dot.classList.remove("on"));
}

function clearTimers(){
  clearTimeout(waitTimer);
  clearTimeout(botTimer);
  sequenceTimers.forEach(clearTimeout);
  sequenceTimers = [];
}

function randomBetween(min,max){
  return Math.random() * (max-min) + min;
}
