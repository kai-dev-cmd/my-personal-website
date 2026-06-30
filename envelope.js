const envelope = document.querySelector(".envelope");

let currentStep = 0;

window.addEventListener("wheel", (event) => {

    if (event.deltaY > 0) {

        // Scroll Down

        if (currentStep < 4) {
            currentStep++;
        }

    } else {

        // Scroll Up

        if (currentStep > 0) {
            currentStep--;
        }

    }

    updateEnvelope();

    function updateEnvelope() {

    envelope.classList.remove(
        "step1",
        "step2",
        "step3",
        "step4"
    );

    if(currentStep >= 1){
        envelope.classList.add("step1");
    }

    if(currentStep >= 2){
        envelope.classList.add("step2");
    }

    if(currentStep >= 3){
        envelope.classList.add("step3");
    }

    if(currentStep >= 4){
        envelope.classList.add("step4");
    }

}

});