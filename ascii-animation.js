
// ASCII Animation Module
const asciiFrames = [
  `                     (･ω･)っ
　　　　　(っ　,ｒ　どどどどど・・・・・
　　　　　 i_ﾉ┘`,
  
  `　　 　 　 ∧＿∧
　　　 ⊂(´･ω･｀)
　　　　 ヽ　⊂　）
　　　　　（⌒） ｜どどどどど・・・・・
　 　 　 　 三 \`Ｊ`,
  
  `　　　∧∧
　　（*･ω･） 　おやすみ・・・
　 ＿|　⊃／(＿＿_
／　└-(＿＿＿_／
￣￣￣￣￣￣￣`,
  
  `　 ＜⌒／ヽ-、_＿_
／＜_/＿＿＿＿／`
];

let currentFrame = 0;
let animationInterval = null;
let asciiContainer = null;

function createAsciiContainer() {
  asciiContainer = document.createElement('div');
  asciiContainer.id = 'ascii-animation';
  asciiContainer.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    background: rgba(255, 255, 255, 0.95);
    border: 2px solid #808080;
    padding: 15px;
    font-family: 'MS Gothic', monospace;
    font-size: 14px;
    white-space: pre;
    z-index: 10000;
    line-height: 1.2;
    box-shadow: 4px 4px 8px rgba(0, 0, 0, 0.3);
    cursor: move;
    user-select: none;
  `;
  
  // Add dark mode support
  if (document.body.classList.contains('dark-mode')) {
    asciiContainer.style.background = 'rgba(45, 45, 45, 0.95)';
    asciiContainer.style.color = '#e0e0e0';
  }
  
  // Make it draggable
  let isDragging = false;
  let currentX;
  let currentY;
  let initialX;
  let initialY;
  let xOffset = 0;
  let yOffset = 0;
  
  asciiContainer.addEventListener('mousedown', dragStart);
  document.addEventListener('mousemove', drag);
  document.addEventListener('mouseup', dragEnd);
  
  function dragStart(e) {
    initialX = e.clientX - xOffset;
    initialY = e.clientY - yOffset;
    
    if (e.target === asciiContainer) {
      isDragging = true;
    }
  }
  
  function drag(e) {
    if (isDragging) {
      e.preventDefault();
      currentX = e.clientX - initialX;
      currentY = e.clientY - initialY;
      xOffset = currentX;
      yOffset = currentY;
      
      setTranslate(currentX, currentY, asciiContainer);
    }
  }
  
  function dragEnd() {
    initialX = currentX;
    initialY = currentY;
    isDragging = false;
  }
  
  function setTranslate(xPos, yPos, el) {
    el.style.transform = `translate3d(${xPos}px, ${yPos}px, 0)`;
  }
  
  // Add close button
  const closeBtn = document.createElement('button');
  closeBtn.textContent = '×';
  closeBtn.style.cssText = `
    position: absolute;
    top: 2px;
    right: 5px;
    background: #c0c0c0;
    border: 1px solid #808080;
    cursor: pointer;
    font-size: 16px;
    line-height: 1;
    padding: 2px 6px;
  `;
  closeBtn.onclick = stopAnimation;
  asciiContainer.appendChild(closeBtn);
  
  // Add content container
  const content = document.createElement('div');
  content.id = 'ascii-content';
  content.style.marginTop = '20px';
  asciiContainer.appendChild(content);
  
  document.body.appendChild(asciiContainer);
  updateFrame();
}

function updateFrame() {
  if (!asciiContainer) return;
  
  const content = document.getElementById('ascii-content');
  if (content) {
    content.textContent = asciiFrames[currentFrame];
    currentFrame = (currentFrame + 1) % asciiFrames.length;
  }
}

function startAnimation() {
  if (animationInterval) return;
  
  if (!asciiContainer) {
    createAsciiContainer();
  } else {
    asciiContainer.style.display = 'block';
  }
  
  animationInterval = setInterval(updateFrame, 2000);
}

function stopAnimation() {
  if (animationInterval) {
    clearInterval(animationInterval);
    animationInterval = null;
  }
  
  if (asciiContainer) {
    asciiContainer.style.display = 'none';
  }
}

function toggleAnimation() {
  if (animationInterval) {
    stopAnimation();
  } else {
    startAnimation();
  }
}

// Export functions
window.asciiAnimation = {
  start: startAnimation,
  stop: stopAnimation,
  toggle: toggleAnimation
};

console.log('ASCII Animation ready! Use /ascii command to toggle');
