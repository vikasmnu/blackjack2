let player = {
    name: "Per",
    chips: 200
}

let cards = []
let sum = 0
let hasBlackJack = false
let isAlive = false
let message = ""
let messageEl = document.getElementById("message-el")
let sumEl = document.getElementById("sum-el")
let cardsEl = document.getElementById("cards-el")
let playerEl = document.getElementById("player-el")
let sparkCanvas = document.getElementById("spark-canvas")
let sparkCtx = sparkCanvas ? sparkCanvas.getContext("2d") : null

let sparks = []
let sparkAnimationId = null
let sparkTimeouts = []
let sparkRepeatTimer = null
let sparkActive = false
let lastSparkTime = 0
const MAX_SPARKS = 260
const SPARK_COLORS = ["#fff8d6", "#ffd700", "#ffc107", "#daa520", "#ff9f1c", "#ffffff"]

playerEl.textContent = player.name + ": $" + player.chips

window.addEventListener("resize", resizeSparkCanvas)

function getRandomCard() {
    let randomNumber = Math.floor( Math.random()*13 ) + 1
    if (randomNumber > 10) {
        return 10
    } else if (randomNumber === 1) {
        return 11
    } else {
        return randomNumber
    }
}

function startGame() {
    isAlive = true
    hasBlackJack = false
    stopSparks()
    messageEl.classList.remove("blackjack-glow")
    let firstCard = getRandomCard()
    let secondCard = getRandomCard()
    cards = [firstCard, secondCard]
    sum = firstCard + secondCard
    renderGame()
}

function renderGame() {
    cardsEl.textContent = "Cards: "
    for (let i = 0; i < cards.length; i++) {
        cardsEl.textContent += cards[i] + " "
    }
    
    sumEl.textContent = "Sum: " + sum
    if (sum <= 20) {
        message = "Do you want to draw a new card?"
    } else if (sum === 21) {
        message = "You've got Blackjack!"
        if (!hasBlackJack) {
            hasBlackJack = true
            messageEl.classList.add("blackjack-glow")
            triggerSparks()
        }
    } else {
        message = "You're out of the game!"
        isAlive = false
    }
    messageEl.textContent = message
}


function newCard() {
    if (isAlive === true && hasBlackJack === false) {
        let card = getRandomCard()
        sum += card
        cards.push(card)
        renderGame()        
    }
}

function resizeSparkCanvas() {
    if (!sparkCanvas || !sparkCtx) {
        return
    }
    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    sparkCanvas.width = Math.floor(window.innerWidth * dpr)
    sparkCanvas.height = Math.floor(window.innerHeight * dpr)
    sparkCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function spawnSparkBurst(originX, originY, count) {
    if (sparks.length + count > MAX_SPARKS) {
        sparks.splice(0, sparks.length + count - MAX_SPARKS)
    }
    for (let i = 0; i < count; i++) {
        let angle = Math.random() * Math.PI * 2
        let speed = 110 + Math.random() * 290
        let life = 0.65 + Math.random() * 0.65
        sparks.push({
            x: originX,
            y: originY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - (60 + Math.random() * 90),
            size: 1.5 + Math.random() * 2.4,
            color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
            alpha: 1,
            life: life,
            maxLife: life,
            twinklePhase: Math.random() * Math.PI * 2
        })
    }
}

function updateAndDrawSparks(timestamp) {
    if (!sparkCtx || !sparkCanvas) {
        sparkAnimationId = null
        return
    }

    if (!lastSparkTime) {
        lastSparkTime = timestamp
    }
    let dt = Math.min((timestamp - lastSparkTime) / 1000, 0.05)
    lastSparkTime = timestamp

    let width = window.innerWidth
    let height = window.innerHeight
    sparkCtx.clearRect(0, 0, width, height)
    sparkCtx.globalCompositeOperation = "lighter"

    let gravity = 320
    let drag = Math.pow(0.92, dt * 60)

    for (let i = sparks.length - 1; i >= 0; i--) {
        let s = sparks[i]
        s.life -= dt
        if (s.life <= 0) {
            sparks.splice(i, 1)
            continue
        }

        s.vx *= drag
        s.vy = s.vy * drag + gravity * dt
        s.x += s.vx * dt
        s.y += s.vy * dt

        let progress = s.life / s.maxLife
        let twinkle = 0.72 + 0.28 * Math.sin(timestamp * 0.025 + s.twinklePhase)
        s.alpha = Math.max(0, progress * twinkle)

        let trailX = s.x - s.vx * 0.03
        let trailY = s.y - s.vy * 0.03

        sparkCtx.strokeStyle = s.color
        sparkCtx.globalAlpha = s.alpha * 0.35
        sparkCtx.lineWidth = s.size * 2.4
        sparkCtx.lineCap = "round"
        sparkCtx.beginPath()
        sparkCtx.moveTo(trailX, trailY)
        sparkCtx.lineTo(s.x, s.y)
        sparkCtx.stroke()

        sparkCtx.globalAlpha = s.alpha
        sparkCtx.lineWidth = s.size
        sparkCtx.beginPath()
        sparkCtx.moveTo(trailX, trailY)
        sparkCtx.lineTo(s.x, s.y)
        sparkCtx.stroke()

        sparkCtx.fillStyle = "#ffffff"
        sparkCtx.globalAlpha = s.alpha * 0.9
        sparkCtx.beginPath()
        sparkCtx.arc(s.x, s.y, s.size * 0.65, 0, Math.PI * 2)
        sparkCtx.fill()
    }

    sparkCtx.globalAlpha = 1
    sparkCtx.globalCompositeOperation = "source-over"

    if (sparks.length > 0 || sparkTimeouts.length > 0 || sparkActive) {
        sparkAnimationId = requestAnimationFrame(updateAndDrawSparks)
    } else {
        sparkAnimationId = null
        lastSparkTime = 0
        sparkCtx.clearRect(0, 0, width, height)
    }
}

function getSparkOrigin() {
    let rect = messageEl.getBoundingClientRect()
    let centerX = rect.width ? rect.left + rect.width / 2 : window.innerWidth / 2
    let centerY = rect.height ? rect.top + rect.height / 2 : window.innerHeight * 0.35
    let sideOffset = Math.min(120, window.innerWidth * 0.28)
    return {
        centerX: centerX,
        centerY: centerY,
        leftX: Math.max(24, centerX - sideOffset),
        rightX: Math.min(window.innerWidth - 24, centerX + sideOffset)
    }
}

function scheduleNextSparkBurst() {
    if (!sparkActive) {
        return
    }
    sparkRepeatTimer = setTimeout(function() {
        sparkRepeatTimer = null
        if (!sparkActive) {
            return
        }
        if (!document.hidden) {
            let origin = getSparkOrigin()
            let spreadX = Math.min(150, window.innerWidth * 0.32)
            let burstX = origin.centerX + (Math.random() * 2 - 1) * spreadX
            let clampedX = Math.max(24, Math.min(window.innerWidth - 24, burstX))
            let burstY = origin.centerY + (Math.random() * 2 - 1) * 35
            spawnSparkBurst(clampedX, burstY, 45)
            startSparkLoop()
        }
        scheduleNextSparkBurst()
    }, 500 + Math.random() * 200)
}

function triggerSparks() {
    if (!sparkCanvas || !sparkCtx) {
        return
    }
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return
    }

    stopSparks()
    resizeSparkCanvas()
    sparkActive = true

    let origin = getSparkOrigin()
    spawnSparkBurst(origin.centerX, origin.centerY, 65)

    let leftTimer = setTimeout(function() {
        sparkTimeouts = sparkTimeouts.filter(function(id) { return id !== leftTimer })
        if (!sparkActive) {
            return
        }
        let current = getSparkOrigin()
        spawnSparkBurst(current.leftX, current.centerY - 15, 40)
        startSparkLoop()
    }, 180)

    let rightTimer = setTimeout(function() {
        sparkTimeouts = sparkTimeouts.filter(function(id) { return id !== rightTimer })
        if (!sparkActive) {
            return
        }
        let current = getSparkOrigin()
        spawnSparkBurst(current.rightX, current.centerY - 15, 40)
        startSparkLoop()
    }, 360)

    sparkTimeouts.push(leftTimer, rightTimer)
    scheduleNextSparkBurst()
    startSparkLoop()
}

function startSparkLoop() {
    if (sparkAnimationId === null) {
        lastSparkTime = 0
        sparkAnimationId = requestAnimationFrame(updateAndDrawSparks)
    }
}

function stopSparks() {
    sparkActive = false
    if (sparkRepeatTimer !== null) {
        clearTimeout(sparkRepeatTimer)
        sparkRepeatTimer = null
    }
    for (let i = 0; i < sparkTimeouts.length; i++) {
        clearTimeout(sparkTimeouts[i])
    }
    sparkTimeouts = []
    sparks = []
    if (sparkAnimationId !== null) {
        cancelAnimationFrame(sparkAnimationId)
        sparkAnimationId = null
    }
    lastSparkTime = 0
    if (sparkCtx) {
        sparkCtx.clearRect(0, 0, window.innerWidth, window.innerHeight)
    }
}
