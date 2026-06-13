/**********************
 * VOICE ENGINE
 **********************/
let voiceEnabled = true;
let voiceRate = 1;
let voicePitch = 1;

let speechQueue = [];
let isSpeaking = false;

function speak(text) {
    if (!("speechSynthesis" in window)) return;
    if (!voiceEnabled) return;

    speechQueue.push(text);
    processSpeechQueue();
}

function processSpeechQueue() {
    if (isSpeaking || speechQueue.length === 0) return;

    isSpeaking = true;

    const text = speechQueue.shift();
    const speech = new SpeechSynthesisUtterance(text);

    speech.rate = voiceRate;
    speech.pitch = 1.2; // 🔥 slightly higher → more natural female tone
    speech.volume = 1;

    const voices = speechSynthesis.getVoices();

    // 🔥 Try to pick a FEMALE voice
    const femaleVoice =
        voices.find(v => v.name.toLowerCase().includes("female")) ||
        voices.find(v => v.name.includes("Google UK English Female")) ||
        voices.find(v => v.name.includes("Microsoft Zira")) ||
        voices.find(v => v.lang === "en-GB") ||
        voices[0]; // fallback

    if (femaleVoice) {
        speech.voice = femaleVoice;
    }

    speech.onend = () => {
        isSpeaking = false;
        processSpeechQueue();
    };

    speechSynthesis.speak(speech);
}
/**********************
 * GLOBAL SVG REFERENCES
 **********************/
const bstSVG = document.getElementById("bstTree");
const avlSVG = document.getElementById("avlTree");
const rbSVG = document.getElementById("rbTree");

const stepInfo = document.getElementById("stepInfo");
let rbRecoloredNodes = new Set();
let currentSearchPath = [];

const rotateSound = new Audio("rotate.mp3");
const rbRotateSound = new Audio("rb-rotate.mp3");
const recolorSound = new Audio("recolor.mp3");

let soundEnabled = true;
/**********************
 * STATISTICS TRACKING
 **********************/

let avlRotationCount = 0;
let rbRotationCount = 0;
let rbRecolorCount = 0;
let statsChart = null;
let bstRotationCount = 0;



/**********************
 * GLOBAL STATE
 **********************/
let bstRoot = null;
let avlRoot = null;
let snapshots = [];
let step = -1;
let prevPositions = {};
let bstSearchPath = [];
let avlSearchPath = [];
let rbSearchPath = [];

function playSound(audio) {
    if (!soundEnabled) return;

    audio.currentTime = 0; // restart sound
    audio.play().catch(() => {}); // avoid browser error
}

/**********************
 * SVG DEFS (GRADIENT + ARROW)
 **********************/
function addSVGDefs(svg) {
  if (svg.querySelector("defs")) return;

  const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  defs.innerHTML = `
    <radialGradient id="nodeGrad" cx="30%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#7dd3fc"/>
      <stop offset="100%" stop-color="#0369a1"/>
    </radialGradient>

    <radialGradient id="rotatedGrad" cx="30%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#fde047"/>
      <stop offset="100%" stop-color="#f97316"/>
    </radialGradient>

    <filter id="glow">
      <feGaussianBlur stdDeviation="3" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>

    <marker id="arrowHead" markerWidth="10" markerHeight="10"
      refX="8" refY="3" orient="auto">
      <path d="M0,0 L0,6 L9,3 z" fill="#fb923c"/>
    </marker>

    <radialGradient id="blackGrad" cx="30%" cy="30%" r="70%">
  <stop offset="0%" stop-color="#1f2937"/>
  <stop offset="100%" stop-color="#000000"/>
</radialGradient>

  `;
  svg.appendChild(defs);
}

/**********************
 * TREE NODE
 **********************/
class Node {
  constructor(value) {
    this.value = value;
    this.left = null;
    this.right = null;
    this.height = 1;
  }
}

class RBNode {
  constructor(value) {
    this.value = value;
    this.left = null;
    this.right = null;
    this.parent = null;
    this.color = "red"; 
  }
}
let rbRoot = null;


/**********************
 * BST INSERT
 **********************/
function insertBST(root, value) {
  if (!root) return new Node(value);
  if (value < root.value) root.left = insertBST(root.left, value);
  else root.right = insertBST(root.right, value);
  return root;
}

/**********************
 * AVL HELPERS
 **********************/
function height(n) { return n ? n.height : 0; }
function balance(n) { return n ? height(n.left) - height(n.right) : 0; }

/**********************
 * ROTATION TRACKING
 **********************/
let currentRotation = "";
let currentRotatedNodes = new Set();
let currentRBRotation = "";

/**********************
 * AVL ROTATIONS
 **********************/
function rotateRight(y) {
  avlRotationCount++;
  playSound(rotateSound);

  const x = y.left;
  const T2 = x.right;

  currentRotatedNodes.add(y.value);
  currentRotatedNodes.add(x.value);

  x.right = y;
  y.left = T2;

  y.height = Math.max(height(y.left), height(y.right)) + 1;
  x.height = Math.max(height(x.left), height(x.right)) + 1;

  return x;
}

function rotateLeft(x) {
  avlRotationCount++;
  playSound(rotateSound);

  const y = x.right;
  const T2 = y.left;

  currentRotatedNodes.add(x.value);
  currentRotatedNodes.add(y.value);

  y.left = x;
  x.right = T2;

  x.height = Math.max(height(x.left), height(x.right)) + 1;
  y.height = Math.max(height(y.left), height(y.right)) + 1;

  return y;
}


function rotateLeftRB(x) {
  if (!x || !x.right) return;

  rbRotationCount++;
  speak(`Red Black Tree: Performing LEFT rotation at node ${x.value}`);
  playSound(rbRotateSound);

  const y = x.right;
  x.right = y.left;

  if (y.left) y.left.parent = x;

  y.parent = x.parent;

  if (!x.parent) rbRoot = y;
  else if (x === x.parent.left) x.parent.left = y;
  else x.parent.right = y;

  y.left = x;
  x.parent = y;
}
function rotateRightRB(x) {
  if (!x || !x.left) return;

  rbRotationCount++;
  speak(`Red Black Tree: Performing RIGHT rotation at node ${x.value}`);
  playSound(rbRotateSound);

  const y = x.left;
  x.left = y.right;

  if (y.right) y.right.parent = x;

  y.parent = x.parent;

  if (!x.parent) rbRoot = y;
  else if (x === x.parent.right) x.parent.right = y;
  else x.parent.left = y;

  y.right = x;
  x.parent = y;
}

/**********************
 * AVL INSERT
 **********************/
function insertAVL(node, value) {
  if (!node) return new Node(value);

  if (value < node.value)
    node.left = insertAVL(node.left, value);
  else if (value > node.value)
    node.right = insertAVL(node.right, value);
  else
    return node; // no duplicates

  // Update height
  node.height = 1 + Math.max(height(node.left), height(node.right));

  let b = balance(node);

  // LL
  // LL
if (b > 1 && value < node.left.value) {
  currentRotation = "LL Rotation";

  speak(`AVL Tree: Performing Left Left rotation`);
  speak(`AVL Tree: Rotating RIGHT at node ${node.value}`);

  return rotateRight(node);

}

// RR
if (b < -1 && value > node.right.value) {
  currentRotation = "RR Rotation";

  speak(`AVL Tree: Performing Right Right rotation`);
  speak(`AVL Tree: Rotating LEFT at node ${node.value}`);

  return rotateLeft(node);
}

// LR
if (b > 1 && value > node.left.value) {
  currentRotation = "LR Rotation";

  speak(`AVL Tree: Performing Left Right rotation`);
  speak(`AVL Tree: Rotating LEFT at node ${node.left.value}`);
  node.left = rotateLeft(node.left);

  speak(`AVL Tree: Rotating RIGHT at node ${node.value}`);
  return rotateRight(node);
}

// RL
if (b < -1 && value < node.right.value) {
  currentRotation = "RL Rotation";

  speak(`AVL Tree: Performing Right Left rotation`);
  speak(`AVL Tree: Rotating RIGHT at node ${node.right.value}`);
  node.right = rotateRight(node.right);

  speak(`AVL Tree: Rotating LEFT at node ${node.value}`);
  return rotateLeft(node);
}
return node;
}

function insertRB(value) {
  const newNode = new RBNode(value);

  let parent = null;
  let current = rbRoot;

  // Normal BST insert
  while (current) {
    parent = current;
    if (value < current.value) {
      current = current.left;
    } else {
      current = current.right;
    }
  }

  newNode.parent = parent;

  if (!parent) {
    rbRoot = newNode;
  } else if (value < parent.value) {
    parent.left = newNode;
  } else {
    parent.right = newNode;
  }

  // Fix Red-Black properties
  fixRBInsert(newNode);
}


function fixRBInsert(node) {
  while (node !== rbRoot && node.parent && node.parent.color === "red") {

    const parent = node.parent;
    const grandparent = parent.parent;
    if (!grandparent) break;

    if (parent === grandparent.left) {
      const uncle = grandparent.right;

      if (uncle && uncle.color === "red") {
 const uncleValue = uncle ? uncle.value : "null";

speak(
  `Red Black Tree: Recoloring parent ${parent.value}, uncle ${uncleValue}, and grandparent ${grandparent.value}`
);

  playSound(recolorSound);

  parent.color = "black";
  uncle.color = "black";
  grandparent.color = "red";

  rbRecolorCount += 3;

  rbRecoloredNodes.add(parent.value);
  rbRecoloredNodes.add(uncle.value);
  rbRecoloredNodes.add(grandparent.value);

  node = grandparent;
} else {

        if (node === parent.right) {
          currentRBRotation = "LR Rotation (RB)";
          
          node = parent;
          rotateLeftRB(node);
        } else {
          currentRBRotation = "LL Rotation (RB)";
          
        }

        parent.color = "black";
        grandparent.color = "red";

        rbRecolorCount += 2;
        rbRecoloredNodes.add(parent.value);
        rbRecoloredNodes.add(grandparent.value);

        rotateRightRB(grandparent);
      }

    } else {
      const uncle = grandparent.left;

      if (uncle && uncle.color === "red") {
        speak("Recoloring parent, uncle, and grandparent nodes");
        parent.color = "black";
        uncle.color = "black";
        grandparent.color = "red";

        rbRecolorCount += 3;
        rbRecoloredNodes.add(parent.value);
        rbRecoloredNodes.add(uncle.value);
        rbRecoloredNodes.add(grandparent.value);

        node = grandparent;
      } else {

        if (node === parent.left) {
          currentRBRotation = "RL Rotation (RB)";
          speak("Right Left rotation in Red Black Tree");
          node = parent;
          rotateRightRB(node);
        } else {
          currentRBRotation = "RR Rotation (RB)";
        }

        parent.color = "black";
        grandparent.color = "red";

        rbRecolorCount += 2;
        rbRecoloredNodes.add(parent.value);
        rbRecoloredNodes.add(grandparent.value);

        rotateLeftRB(grandparent);
      }
    }
  }

  if (rbRoot) rbRoot.color = "black";
}

function deleteAVL(root, key) {
  playSound(recolorSound);
    if (!root) return root;

    if (key < root.value) {
        root.left = deleteAVL(root.left, key);
    } else if (key > root.value) {
        root.right = deleteAVL(root.right, key);
    } else {
        // Node found

        // One child or no child
        if (!root.left || !root.right) {
            let temp = root.left ? root.left : root.right;

            if (!temp) {
                root = null;
            } else {
                root = temp;
            }
        } else {
            // Two children
            let temp = findMin(root.right);
            root.value = temp.value;
            root.right = deleteAVL(root.right, temp.value);
        }
    }

    if (!root) return root;

    // Update height
    root.height = 1 + Math.max(height(root.left), height(root.right));

    let b = balance(root);

    // LL
    if (b > 1 && balance(root.left) >= 0) {
        currentRotation = "LL Rotation";
        speak("Balancing AVL using Left Left rotation after deletion");
        return rotateRight(root);
    }

    // LR
    if (b > 1 && balance(root.left) < 0) {
        currentRotation = "LR Rotation";
        speak("Balancing AVL using Left Right rotation after deletion");
        root.left = rotateLeft(root.left);
        return rotateRight(root);
    }

    // RR
    if (b < -1 && balance(root.right) <= 0) {
        currentRotation = "RR Rotation";
        speak("Balancing AVL using Right Right rotation after deletion");
        return rotateLeft(root);
    }

    // RL
    if (b < -1 && balance(root.right) > 0) {
        currentRotation = "RL Rotation";
        speak("Balancing AVL using Right Left rotation after deletion");
        root.right = rotateRight(root.right);
        return rotateLeft(root);
    }

    return root;
    
}

/**********************
 * SNAPSHOT
 **********************/
function saveSnapshot(action) {
  snapshots.push({
    bst: structuredClone(bstRoot),
    avl: structuredClone(avlRoot),
    rb: structuredClone(rbRoot),
    action,
    rotation: currentRotation,
    rbRotation: currentRBRotation,
    rotatedNodes: [...currentRotatedNodes],
    rbRecolored: [...rbRecoloredNodes]
  });
  step = snapshots.length - 1;

  currentRotation = "";
  currentRBRotation = "";
  currentRotatedNodes.clear();
  rbRecoloredNodes.clear();
}
/**********************
 * INSERT HANDLER
 **********************/
function insert() {
  const input = document.getElementById("value");
  const val = Number(input.value);

  if (isNaN(val)) return;

  bstRoot = insertBST(bstRoot, val);
  avlRoot = insertAVL(avlRoot, val);
  insertRB(val);

  speak(`Inserted ${val} into trees`);

  saveSnapshot(`Inserted ${val}`);
  render();

  input.value = "";   
  updateStats();
}


function getBalanceValue(node) {
  if (!node) return 0;
  return height(node.left) - height(node.right);
}

function drawBTree(svg, node, x, y, levelGap = 70, siblingGap = 50) {
  if (!node) return;

  // draw this node
  drawBTreeNode(svg, x, y, node.keys);

  // draw children
  const childCount = node.children.length;

  for (let i = 0; i < childCount; i++) {
    const child = node.children[i];
    const childX = x + (i - (childCount - 1) / 2) * siblingGap * (childCount);
    const childY = y + levelGap;

    // draw line from this node to child
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", x);
    line.setAttribute("y1", y + 15);
    line.setAttribute("x2", childX);
    line.setAttribute("y2", childY - 15);
    svg.appendChild(line);

    drawBTree(svg, child, childX, childY, levelGap, siblingGap * 0.6);
  }
}
function drawBTreeNode(svg, x, y, keys) {
  let offset = -(keys.length - 1) * 20;

  keys.forEach((key) => {
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");

    circle.setAttribute("cx", x + offset);
    circle.setAttribute("cy", y);
    circle.setAttribute("r", 18);

    // ✅ FIXED SEARCH HIGHLIGHT
if (currentSearchPath && currentSearchPath.includes(key))  {
      circle.setAttribute("fill", "#22c55e");
    } else {
      circle.setAttribute("fill", "white");
    }

    circle.setAttribute("stroke", "#047857");
    circle.setAttribute("stroke-width", "2");
    svg.appendChild(circle);

    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", x + offset);
    text.setAttribute("y", y + 5);
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("fill", "black");
    text.textContent = key;

    svg.appendChild(text);

    offset += 40;
  });
}

/**********************
 * DRAW TREE
 **********************/
function drawTree(svg, node, x, y, gap, rotatedNodes, showBalance, currentSearchPath = []){
  if (!node) return;

  if (node.left) {
    drawLine(svg, x, y, x - gap, y + 70);
    drawTree(svg, node.left, x - gap, y + 70, gap / 1.8, rotatedNodes, showBalance, currentSearchPath);;
  }

  if (node.right) {
    drawLine(svg, x, y, x + gap, y + 70);
    drawTree(svg, node.right, x + gap, y + 70, gap / 1.8, rotatedNodes, showBalance, currentSearchPath);;
  }

  drawNode(svg, x, y, node, rotatedNodes, showBalance, currentSearchPath);;
}

function drawNode(svg, x, y, node, rotatedNodes, showBalance, currentSearchPath = []) {
  const value = node.value;
  const prev = prevPositions[value] || { x, y };

  const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  const t = document.createElementNS("http://www.w3.org/2000/svg", "text");

  c.setAttribute("cx", prev.x);
  c.setAttribute("cy", prev.y);
  c.setAttribute("r", 18);

  t.setAttribute("x", prev.x);
  t.setAttribute("y", prev.y + 5);
  t.setAttribute("text-anchor", "middle");
  t.textContent = value;

  c.style.transition = "cx 1.5s ease, cy 1.5s ease";
  t.style.transition = "x 1.5s ease, y 1.5s ease";

  // Highlight rotated nodes
  // Highlight rotated nodes OR search path
if (currentSearchPath && currentSearchPath.includes(value)) {
  c.style.fill = "#22c55e"; // green search highlight
  c.style.stroke = "#14532d";
  c.style.strokeWidth = "3";
}
else if (rotatedNodes.includes(value)) {
  c.style.fill = "url(#rotatedGrad)";
  c.style.stroke = "#facc15";
  c.style.strokeWidth = "3";
  c.style.filter = "url(#glow)";
} else {
  c.style.fill = "url(#nodeGrad)";
}

  svg.appendChild(c);
  svg.appendChild(t);

  // 🔢 BALANCE FACTOR TEXT
  if (showBalance) {
    const bf = getBalanceValue(node);

    const bfText = document.createElementNS("http://www.w3.org/2000/svg", "text");
    bfText.setAttribute("x", prev.x + 24);
    bfText.setAttribute("y", prev.y - 10);
    bfText.setAttribute("class", "balance-text");
    bfText.textContent = bf;

    bfText.style.transition = "x 1.5s ease, y 1.5s ease";

    svg.appendChild(bfText);

    requestAnimationFrame(() => {
      bfText.setAttribute("x", x + 24);
      bfText.setAttribute("y", y - 10);
    });
  }

  requestAnimationFrame(() => {
    c.setAttribute("cx", x);
    c.setAttribute("cy", y);
    t.setAttribute("x", x);
    t.setAttribute("y", y + 5);
  });

  prevPositions[value] = { x, y };
}


function drawLine(svg, x1, y1, x2, y2) {
  const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
  l.setAttribute("x1", x1);
  l.setAttribute("y1", y1);
  l.setAttribute("x2", x2);
  l.setAttribute("y2", y2);
  l.setAttribute("stroke", "#94a3b8");
  l.setAttribute("stroke-width", "2");
  svg.appendChild(l);
}


function drawTreeRB(svg, node, x, y, gap, recoloredNodes, currentSearchPath = []) {
  if (!node) return;

  if (node.left) {
    drawLine(svg, x, y, x - gap, y + 70);
    drawTreeRB(svg, node.left, x - gap, y + 70, gap / 1.8, recoloredNodes, currentSearchPath);

  }

  if (node.right) {
    drawLine(svg, x, y, x + gap, y + 70);
    drawTreeRB(svg, node.right, x + gap, y + 70, gap / 1.8, recoloredNodes, currentSearchPath);
  }

  drawRBNode(svg, x, y, node, recoloredNodes, currentSearchPath);
}

function drawRBNode(svg, x, y, node, recoloredNodes = [], currentSearchPath = []){
  const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  const t = document.createElementNS("http://www.w3.org/2000/svg", "text");

  c.setAttribute("cx", x);
  c.setAttribute("cy", y);
  c.setAttribute("r", 22);

  // 🔍 SEARCH PATH HIGHLIGHT (FIXED)
if (currentSearchPath && currentSearchPath.includes(node.value))  {
    c.setAttribute("fill", "#22c55e"); // green
    c.setAttribute("stroke", "#14532d");
  } else {
    if (node.color === "red") {
      c.setAttribute("fill", "#dc2626");
      c.setAttribute("stroke", "#7f1d1d");
    } else {
      c.setAttribute("fill", "#000000");
      c.setAttribute("stroke", "#374151");
    }
  }

  c.setAttribute("stroke-width", "3");

  if (recoloredNodes.includes(node.value)) {
    c.style.filter = "drop-shadow(0 0 15px gold)";
  }

  t.setAttribute("x", x);
  t.setAttribute("y", y + 5);
  t.setAttribute("text-anchor", "middle");
  t.setAttribute("fill", "white");
  t.setAttribute("font-weight", "bold");
  t.setAttribute("font-size", "14px");
  t.textContent = node.value;

  svg.appendChild(c);
  svg.appendChild(t);
}
  
/**********************
 * ROTATION ARROW (FIXED)
 **********************/
function drawRotationArrow(type, nodes) {
  if (nodes.length < 2) return;

  const [a, b] = nodes;
  const p1 = prevPositions[a];
  const p2 = prevPositions[b];
  if (!p1 || !p2) return;

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  const midX = (p1.x + p2.x) / 2;
  const curve = type.includes("L") ? -80 : 80;

  path.setAttribute(
    "d",
    `M ${p1.x} ${p1.y}
     Q ${midX} ${Math.min(p1.y, p2.y) + curve}
     ${p2.x} ${p2.y}`
  );

  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "#fb923c");
  path.setAttribute("stroke-width", "4");
  path.setAttribute("marker-end", "url(#arrowHead)");

  avlSVG.appendChild(path);

  const len = path.getTotalLength();
  path.style.strokeDasharray = len;
  path.style.strokeDashoffset = len;

  path.animate(
    [{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
    { duration: 2200, easing: "ease-in-out" }
  );

  setTimeout(() => path.remove(), 2400);
}


/**********************
 * RENDER
 **********************/
function render() {
  while (bstSVG.firstChild) bstSVG.removeChild(bstSVG.firstChild);
  avlSVG.innerHTML = "";
  rbSVG.innerHTML = "";

  addSVGDefs(bstSVG);
  addSVGDefs(avlSVG);
  addSVGDefs(rbSVG);

  const snap = snapshots[step];
  if (!snap) return;

  document.getElementById("avlRotationInfo").innerText = "";
document.getElementById("rbRotationInfo").innerText = "";

document.getElementById("rbRotationInfo").innerText =
  snap.rbRotation ? snap.rbRotation : "No Rotation";

document.getElementById("avlRotationInfo").innerText =
  snap.rotation ? snap.rotation : "No Rotation";

  // Draw Level Guides FIRST (behind nodes)
drawLevelGuides(bstSVG, snap.bst);
drawLevelGuides(avlSVG, snap.avl);
drawLevelGuides(rbSVG, snap.rb);

// Then draw trees
drawTree(bstSVG, snap.bst, 210, 40, 100, [], false, bstSearchPath);
drawTree(avlSVG, snap.avl, 210, 40, 100, snap.rotatedNodes, true, avlSearchPath);
drawTreeRB(rbSVG, snap.rb, 210, 40, 100, snap.rbRecolored, rbSearchPath);

if (snap.rotation) {
    explainRotation(snap.rotation);

  setTimeout(() => {
    drawRotationArrow(snap.rotation, snap.rotatedNodes);
  }, 600);
}
  stepInfo.innerText =
    `Step ${step + 1}/${snapshots.length} — ${snap.action}`;
    function showHeight(svg, root) {
 const h = Math.max(getHeight(root) - 1, 0);
  const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
  text.setAttribute("x", 300);
  text.setAttribute("y", 20);
  text.setAttribute("fill", "#38bdf8");
  text.setAttribute("font-size", "14px");
  text.textContent = "Height: " + h;

  svg.appendChild(text);
}
const section = document.getElementById("compareSection");
if (section.style.display === "block") {
    renderComparison();
}
showHeight(bstSVG, snap.bst);
showHeight(avlSVG, snap.avl);
showHeight(rbSVG, snap.rb);

}


function getHeight(node) {
  if (!node) return 0;

  const leftH = node.left ? getHeight(node.left) : 0;
  const rightH = node.right ? getHeight(node.right) : 0;

  return 1+ Math.max(leftH, rightH);
}

function getNodeCount(node) {
    if (!node) return 0;
    return 1 + getNodeCount(node.left) + getNodeCount(node.right);
}
/**********************
 * NAVIGATION
 **********************/
function nextStep() {
  if (step < snapshots.length - 1) {
    step++;
    render();
  }
}

function prevStep() {
  if (step > 0) {
    step--;
    render();
  }
}

/**********************
 * RESET
 **********************/
function resetTrees() {
  bstRoot = null;
  avlRoot = null;
  rbRoot = null;

  snapshots = [];
  prevPositions = {};
  step = -1;

  avlRotationCount = 0;
  rbRotationCount = 0;
  rbRecolorCount = 0;

  bstSVG.innerHTML = "";
  avlSVG.innerHTML = "";
  rbSVG.innerHTML = "";

  stepInfo.innerText = "Step 0";

  document.getElementById("avlRotationInfo").innerText = "";
  document.getElementById("rbRotationInfo").innerText = "";

  updateStats();
}

function toggleMenu() {
    const menu = document.getElementById("treeOptions");
    menu.style.display =
        menu.style.display === "block" ? "none" : "block";
}

function openTree(page) {
    window.location.href = page;
}



function initChart() {
    const ctx = document.getElementById("statsChart").getContext("2d");

    statsChart = new Chart(ctx, {
        type: "bar",
        data: {
            labels: ["Height", "Rotations", "Recolorings"],
            datasets: [
                {
                    label: "Binary Search Tree",
                    data: [0, 0, 0],
                    backgroundColor: "rgba(10, 245, 14, 0.7)",
                    categoryPercentage: 0.8,
                    barPercentage: 0.8
                },
                {
                    label: "AVL Tree",
                    data: [0, 0, 0],
                    backgroundColor: "rgba(52, 127, 247, 0.7)",
                    categoryPercentage: 0.8,
                    barPercentage: 0.8
                },
                {
                    label: "Red-Black Tree",
                    data: [0, 0, 0],
                    backgroundColor: "rgba(244, 24, 24, 0.7)",
                    categoryPercentage: 0.8,
                    barPercentage: 0.8
                }

            ]
            
        },
        options: {
            responsive: true,
            animation: {
                duration: 800
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
          
        }
    });
}

function updateStats() {
    if (!statsChart) return;

    const avlHeight = getHeight(avlRoot)-1;
    const rbHeight = getHeight(rbRoot)-1;
    const bstHeight = getHeight(bstRoot)-1;

    const avlNodes = getNodeCount(avlRoot);
    const rbNodes = getNodeCount(rbRoot);
    const bstNodes = getNodeCount(bstRoot);

    const avlTheoretical = avlNodes > 0 ? Math.log2(avlNodes).toFixed(2) : 0;
    const rbTheoretical = rbNodes > 0 ? Math.log2(rbNodes).toFixed(2) : 0;
    const bstTheoretical = bstNodes > 0 ? Math.log2(bstNodes).toFixed(2) : 0;

    statsChart.data.labels = [
        "Height",
        "Complexities",
        "Rotations",
        "Recolorings"
    ];

// BST
statsChart.data.datasets[0].data = [
    bstHeight,
    bstTheoretical,
    0,
    0
];

// AVL
statsChart.data.datasets[1].data = [
    avlHeight,
    avlTheoretical,
    avlRotationCount,
    0
];

// RB
statsChart.data.datasets[2].data = [
    rbHeight,
    rbTheoretical,
    rbRotationCount,
    rbRecolorCount
];

    statsChart.update();
}

function toggleStatsPanel() {
    const panel = document.getElementById("statsContainer");

    if (panel.style.display === "none") {
        panel.style.display = "block";

        setTimeout(() => {
            if (!statsChart) {
                initChart();
            } else {
                statsChart.resize();
            }
            updateStats();
        }, 200);

    } else {
        panel.style.display = "none";
    }
}

function drawLevelGuides(svg, root) {
  if (!root) return;

  const height = getHeight(root);
  const levelGap = 70;
  const startY = 40;

  for (let i = 0; i < height; i++) {
    const y = startY + i * levelGap;

    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", 0);
    line.setAttribute("y1", y);
    line.setAttribute("x2", svg.clientWidth);
    line.setAttribute("y2", y);
    line.setAttribute("stroke", "#cbd5e1");
    line.setAttribute("stroke-width", "1");
    line.setAttribute("stroke-dasharray", "4,8");
    line.setAttribute("opacity", "0.35");   // 🔥 more subtle
    svg.appendChild(line);

    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", 8);
    text.setAttribute("y", y - 6);
    text.setAttribute("fill", "#94a3b8");
    text.setAttribute("font-size", "10px");
    text.setAttribute("font-family", "Inter, sans-serif");
    text.setAttribute("opacity", "0.4");   // 
    text.textContent = i; 

    svg.appendChild(text);
  }
}

// Allow Enter key to insert value
document.getElementById("value").addEventListener("keypress", function(event) {
    if (event.key === "Enter") {
        event.preventDefault();
        insert(); // calls your existing insert function
    }
});

function deleteNode() {
    const value = parseInt(document.getElementById("value").value);

    if (isNaN(value)) {
        alert("Enter a value");
        return;
    }

    currentRBRotation = "";
    rbRecoloredNodes.clear();

    // Track if node existed
   const bstBefore = JSON.stringify(bstRoot ?? {});

    bstRoot = deleteBST(bstRoot, value);
    avlRoot = deleteAVL(avlRoot, value);
    deleteRB(value);

    const bstAfter = JSON.stringify(bstRoot);

    if (bstBefore === bstAfter) {
        speak(`Value ${value} not found in trees`);
        alert("Value not found ❌");
        return;
    }

    saveSnapshot(`Deleted ${value}`);
    render();

    speak(`Deleted ${value} from all trees`);

    document.getElementById("value").value = "";
}

function deleteBST(root, key) {
    if (!root) return null;

    if (key < root.value) {
        root.left = deleteBST(root.left, key);
    } 
    else if (key > root.value) {
        root.right = deleteBST(root.right, key);
    } 
    else {
        // No child
        if (!root.left && !root.right) return null;

        // One child
        if (!root.left) return root.right;
        if (!root.right) return root.left;

        // Two children
        let minNode = findMin(root.right);
        root.value = minNode.value;
        root.right = deleteBST(root.right, minNode.value);
    }

    return root;
}

function findMin(node) {
    while (node.left) node = node.left;
    return node;
}

let searchPath = [];


function searchNode() {
    const value = parseInt(document.getElementById("value").value);

    if (isNaN(value)) {
        alert("Enter a value");
        return;
    }

    // Clear paths
    bstSearchPath = [];
    avlSearchPath = [];
    rbSearchPath = [];

    // Search separately in each tree
    const foundBST = searchBSTPath(bstRoot, value, bstSearchPath);
    const foundAVL = searchBSTPath(avlRoot, value, avlSearchPath);
    const foundRB  = searchBSTPath(rbRoot, value, rbSearchPath);

    saveSnapshot(`Searched ${value}`);
    render();

    if (foundBST || foundAVL || foundRB) {
        speak(`Value ${value} found`);
    } else {
        speak(`Value ${value} not found`);
    }


    // Clear after animation
    setTimeout(() => {
        bstSearchPath = [];
        avlSearchPath = [];
        rbSearchPath = [];
    }, 2500);
}


function explainRotation(type) {
    if (!type) return;

    const messages = {
        "LL Rotation": "AVL Tree: Performing Left Left rotation",
        "RR Rotation": "AVL Tree: Performing Right Right rotation",
        "LR Rotation": "AVL Tree: Performing Left Right rotation",
        "RL Rotation": "AVL Tree: Performing Right Left rotation"
    };

    if (messages[type]) {
        speak(messages[type]);
    }
}

explainRotation(currentRotation);

function deleteRB(value) {
    let node = rbRoot;

    // Find node
    while (node && node.value !== value) {
        if (value < node.value) node = node.left;
        else node = node.right;
    }

    if (!node) return;

    deleteRBNode(node);
}
function deleteRBNode(node) {
    let y = node;
    let yOriginalColor = y.color;
    let x;

    // Case 1: Node has at most one child
    if (!node.left) {
        x = node.right;
        transplant(node, node.right);
    } else if (!node.right) {
        x = node.left;
        transplant(node, node.left);
    } 
    // Case 2: Node has two children
    else {
        y = minimum(node.right);
        yOriginalColor = y.color;
        x = y.right;

        if (y.parent === node) {
            if (x) x.parent = y;
        } else {
            transplant(y, y.right);
            y.right = node.right;
            y.right.parent = y;
        }

        transplant(node, y);
        y.left = node.left;
        y.left.parent = y;
        y.color = node.color;
    }

    // Fix if black node deleted

    if (yOriginalColor === "black") {
    fixRBDelete(x);
}


}
function transplant(u, v) {
    if (!u.parent) rbRoot = v;
    else if (u === u.parent.left) u.parent.left = v;
    else u.parent.right = v;

    if (v) v.parent = u.parent;
}
function minimum(node) {
    while (node.left) node = node.left;
    return node;
}
function fixRBDelete(x) {
    while (x !== rbRoot && x && x.color === "black")  {

        if (!x || !x.parent) break; // ✅ safety

        if (x === x.parent.left) {
            let w = x.parent.right;

            if (!w) {
                x = x.parent;
                continue;
            }

            // 🔴 Case 1: sibling is red
            if (w.color === "red") {
                speak(`Red Black Tree Delete Fix: Case 1 - Red sibling at node ${x.parent.value}`);

                currentRBRotation = "Case 1 (Left Rotate)";
                rbRotationCount++;

                w.color = "black";
                x.parent.color = "red";

                rbRecoloredNodes.add(w.value);
                rbRecoloredNodes.add(x.parent.value);
                rbRecolorCount += 2;

                rotateLeftRB(x.parent);
                w = x.parent.right;
            }

            // ⚫ Case 2: both children black
            if (
                (!w.left || w.left.color === "black") &&
                (!w.right || w.right.color === "black")
            ) {
                speak(`Red Black Tree Delete Fix: Case 2 - Recoloring sibling`);

                w.color = "red";
                rbRecoloredNodes.add(w.value);
                rbRecolorCount++;

                x = x.parent;
            } else {

                // ⚫ Case 3: right child black
                if (!w.right || w.right.color === "black") {
                    speak(`Red Black Tree Delete Fix: Case 3 - Preparing rotation`);

                    if (w.left) {
                        w.left.color = "black";
                        rbRecoloredNodes.add(w.left.value);
                    }

                    w.color = "red";
                    rbRecoloredNodes.add(w.value);
                    rbRecolorCount += 2;

                    currentRBRotation = "Case 3 (Right Rotate)";
                    rbRotationCount++;

                    rotateRightRB(w);
                    w = x.parent.right;
                }

                // ⚫ Case 4: final fix
                speak(`Red Black Tree Delete Fix: Case 4 - Final rotation`);

                currentRBRotation = "Case 4 (Left Rotate)";
                rbRotationCount++;

                w.color = x.parent.color;
                x.parent.color = "black";

                if (w.right) {
                    w.right.color = "black";
                    rbRecoloredNodes.add(w.right.value);
                }

                rbRecoloredNodes.add(w.value);
                rbRecoloredNodes.add(x.parent.value);
                rbRecolorCount += 3;

                rotateLeftRB(x.parent);
                x = rbRoot;
            }

        } else {
            let w = x.parent.left;

            if (!w) {
                x = x.parent;
                continue;
            }

            // 🔴 Case 1
            if (w.color === "red") {
                speak("Case 1: Red sibling, performing rotation");

                currentRBRotation = "Case 1 (Right Rotate)";
                rbRotationCount++;

                w.color = "black";
                x.parent.color = "red";

                rbRecoloredNodes.add(w.value);
                rbRecoloredNodes.add(x.parent.value);
                rbRecolorCount += 2;

                rotateRightRB(x.parent);
                w = x.parent.left;
            }

            // ⚫ Case 2
            if (
                (!w.left || w.left.color === "black") &&
                (!w.right || w.right.color === "black")
            ) {
                speak("Case 2: Recoloring sibling");

                w.color = "red";
                rbRecoloredNodes.add(w.value);
                rbRecolorCount++;

                x = x.parent;
            } else {

                // ⚫ Case 3
                if (!w.left || w.left.color === "black") {
                    speak("Case 3: Preparing rotation");

                    if (w.right) {
                        w.right.color = "black";
                        rbRecoloredNodes.add(w.right.value);
                    }

                    w.color = "red";
                    rbRecoloredNodes.add(w.value);
                    rbRecolorCount += 2;

                    currentRBRotation = "Case 3 (Left Rotate)";
                    rbRotationCount++;

                    rotateLeftRB(w);
                    w = x.parent.left;
                }

                // ⚫ Case 4
                speak("Case 4: Final rotation fix");

                currentRBRotation = "Case 4 (Right Rotate)";
                rbRotationCount++;

                w.color = x.parent.color;
                x.parent.color = "black";

                if (w.left) {
                    w.left.color = "black";
                    rbRecoloredNodes.add(w.left.value);
                }

                rbRecoloredNodes.add(w.value);
                rbRecoloredNodes.add(x.parent.value);
                rbRecolorCount += 3;

                rotateRightRB(x.parent);
                x = rbRoot;
            }
        }
    }

    if (x) x.color = "black";
}




function searchBST(node, value) {
    if (!node) return false;

    searchPath.push(node.value); // track path

    if (value === node.value) return true;

    if (value < node.value)
        return searchBST(node.left, value);
    else
        return searchBST(node.right, value);
}

function searchBSTPath(node, value, path) {
    if (!node) return false;

    path.push(node.value);

    if (value === node.value) return true;

    if (value < node.value)
        return searchBSTPath(node.left, value, path);
    else
        return searchBSTPath(node.right, value, path);
}

function showSearchComplexity() {
    const panel = document.getElementById("complexityInfo");

    const bstH = getHeight(bstRoot);
    const avlNodes = getNodeCount(avlRoot);
    const rbNodes = getNodeCount(rbRoot);

    panel.innerHTML = `
        <h3>🔍 Search Complexity Analysis</h3>

        <p><b>BST:</b> O(h) → O(${bstH}) 
        <br><small>(Worst case: O(n), Skewed tree)</small></p>

        <p><b>AVL Tree:</b> O(log n) 
        → ~O(${Math.log2(avlNodes || 1).toFixed(2)})</p>

        <p><b>Red-Black Tree:</b> O(log n) 
        → ~O(${Math.log2(rbNodes || 1).toFixed(2)})</p>
    `;

    panel.style.display = "block";
}

function toggleVoice() {
    voiceEnabled = !voiceEnabled;

    if (!voiceEnabled) {
        window.speechSynthesis.cancel(); // stop current voice
    }

    alert("Voice " + (voiceEnabled ? "Enabled 🔊" : "Disabled 🔇"));
}

function setVoiceRate(value) {
    voiceRate = parseFloat(value);
}

function setVoicePitch(value) {
    voicePitch = parseFloat(value);
}

function showInfo(type) {
    const panel = document.getElementById("infoPanel");

    let content = "";

    if (type === "bst") {
        content = `
            <h2>🌳 Binary Search Tree (BST)</h2>
            <p><b>Definition:</b> A tree where left child < node < right child.</p>

            <p><b>Properties:</b></p>
            <ul>
                <li>No balancing</li>
                <li>Can become skewed</li>
            </ul>

            <p><b>Time Complexity:</b></p>
            <ul>
                <li>Best: O(log n)</li>
                <li>Worst: O(n)</li>
            </ul>

            <p><b>Use Case:</b> Simple searching, teaching basic trees</p>
        `;
    }

    else if (type === "avl") {
        content = `
            <h2>⚖️ AVL Tree</h2>
            <p><b>Definition:</b> Self-balancing BST.</p>

            <p><b>Properties:</b></p>
            <ul>
                <li>Balance Factor = -1, 0, +1</li>
                <li>Uses rotations (LL, RR, LR, RL)</li>
            </ul>

            <p><b>Time Complexity:</b></p>
            <ul>
                <li>Search: O(log n)</li>
                <li>Insert/Delete: O(log n)</li>
            </ul>

            <p><b>Use Case:</b> Fast lookup systems</p>
        `;
    }

    else if (type === "rb") {
        content = `
            <h2>🔴⚫ Red-Black Tree</h2>
            <p><b>Definition:</b> Balanced BST using colors.</p>

            <p><b>Properties:</b></p>
            <ul>
                <li>Every node is Red or Black</li>
                <li>No two consecutive red nodes</li>
                <li>Equal black height paths</li>
            </ul>

            <p><b>Time Complexity:</b></p>
            <ul>
                <li>Search: O(log n)</li>
                <li>Insert/Delete: O(log n)</li>
            </ul>

            <p><b>Use Case:</b> Used in STL maps, databases</p>
        `;
    }

    panel.innerHTML = content;
    panel.style.display = "block";
}

function toggleComparison(event) {
    const section = document.getElementById("compareSection");
    const btn = event.target;

    if (section.style.display === "none") {
        section.style.display = "block";
        btn.innerText = "❌ Hide Comparison";

        renderComparison();
    } else {
        section.style.display = "none";
        btn.innerText = "🔍 Show Comparison";
    }
}
function renderComparison() {
    if (step <= 0) return; // no previous state

    const before = snapshots[step - 1];
    const after = snapshots[step];

    const beforeAVL = document.getElementById("beforeAVL");
    const afterAVL = document.getElementById("afterAVL");

    const beforeRB = document.getElementById("beforeRB");
    const afterRB = document.getElementById("afterRB");

    // Clear SVGs
    beforeAVL.innerHTML = "";
    afterAVL.innerHTML = "";
    beforeRB.innerHTML = "";
    afterRB.innerHTML = "";

    addSVGDefs(beforeAVL);
    addSVGDefs(afterAVL);
    addSVGDefs(beforeRB);
    addSVGDefs(afterRB);

    // 🔹 BEFORE TREES
    drawTree(beforeAVL, before.avl, 200, 40, 100, [], true);
    drawTreeRB(beforeRB, before.rb, 200, 40, 100, []);

    // 🔹 AFTER TREES (with highlights)
    drawTree(afterAVL, after.avl, 200, 40, 100, after.rotatedNodes, true);
    drawTreeRB(afterRB, after.rb, 200, 40, 100, after.rbRecolored);
}