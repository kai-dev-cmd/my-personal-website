document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener("click", function (e) {
        e.preventDefault();

        const target = document.querySelector(this.getAttribute("href"));

        target.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });
});

const word = document.getElementById("typing-word");

const original = "build";
const target = "building";

window.addEventListener("load", () => {

    setTimeout(() => {

        erase();

    }, 1200);

});

function erase(){

    let current = original;

    const eraseInterval = setInterval(() => {

        if(current.length > 0){

            current = current.slice(0,-1);

            word.textContent = current;

        }else{

            clearInterval(eraseInterval);

            setTimeout(type,250);

        }

    },70);

}

function type(){

    let index = 0;

    const typeInterval = setInterval(() =>{

        index++;

        word.textContent = target.slice(0,index);

        if(index === target.length){

            clearInterval(typeInterval);

        }

    },140);

}

const hero = document.querySelector("#hero");

window.addEventListener("scroll", () => {
    const scrollAmount = window.scrollY;
    const maxScroll = 350;

    const progress = Math.min(scrollAmount / maxScroll, 1);

    const bottomOpacity = 0.5 + progress * 0.5;

    hero.style.setProperty("--hero-mask-bottom", bottomOpacity);
});