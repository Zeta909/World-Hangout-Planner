const addCityButton = document.getElementById("add-city-button");
const cityForm = document.getElementById("city-form");
const addCityContainer = document.querySelector(".add-city-container");
const cancelCityButton = document.getElementById("cancel-city");

const hostContainer = document.getElementById("host-container");
const clockContainer = document.querySelector(".clock-container");

const friendNameInput = document.getElementById("friend-name");
const cityNameInput = document.getElementById("city-name");
const citySuggestions = document.getElementById("city-suggestions");
const submitCityButton = document.getElementById("submit-city");

const friends = [];
const MAX_CITIES = 11;

let selectedCity = null;
let host = null;
let masterTimestamp = Date.now();

function savePlanner() {

    const plannerData = {
        friends: friends,
        hostIndex: friends.indexOf(host),
        masterTimestamp: masterTimestamp,
        savedAt: Date.now()
    };

    localStorage.setItem(
        "worldHangoutPlanner",
        JSON.stringify(plannerData)
    );
}

addCityButton.addEventListener("click", function() {
    cityForm.style.display = "block";
    addCityContainer.style.display = "none";

});

cancelCityButton.addEventListener("click", function() {
    cityForm.style.display = "none";
    addCityContainer.style.display = "flex";

    friendNameInput.value = "";
    cityNameInput.value = "";
    citySuggestions.innerHTML = "";
    selectedCity = null;
    
});

cityNameInput.addEventListener("input", async function(){

    selectedCity = null;
    citySuggestions.innerHTML ="";

    const search = cityNameInput.value.trim();

    if(search.length < 2) return;

    try{
        const response = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(search)}&count=8&language=en&format=json`
        );

        const data = await response.json();

        if (!data.results) return;

        data.results.forEach(function(city) {
            
            const option = document.createElement("div");
            option.classList.add("city-option");

            option.textContent =
            `${city.name}, ${city.admin1 ? city.admin1 + ", " : ""}${city.country}`;

            option.addEventListener("click", function() {
                
                selectedCity = {
                    name: city.name,
                    country: city.country,
                    timezone: city.timezone
                };

                cityNameInput.value = `${city.name}, ${city.country}`;
                citySuggestions.innerHTML = "";
            });

            citySuggestions.appendChild(option);
        });

    } catch (error) {
        console.error("City search failed:", error);
    }

});

function formatTime(timezone) {

    return new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
    }).format(masterTimestamp);
}

function formatDate(timezone) {

    return new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    }).format(masterTimestamp);
}

function createAnalogClock() {
    const clockFace = document.createElement("div");
    clockFace.classList.add("analog-clock");

    const hourHand = document.createElement("div");
    hourHand.classList.add("clock-hand", "hour-hand");

    const minuteHand = document.createElement("div");
    minuteHand.classList.add("clock-hand", "minute-hand");

    const secondHand = document.createElement("div");
    secondHand.classList.add("clock-hand", "second-hand");

    const center = document.createElement("div");
    center.classList.add("clock-center");

    for (let number = 1; number <= 12; number++) {
        const numberElement = document.createElement("div");

        numberElement.classList.add("clock-number");
        numberElement.textContent = number;

        const angle = number * 30;
        const radius = 56;

        const clockCenter= 71;

        const x = clockCenter + radius * Math.sin(angle * Math.PI /180);
        const y = clockCenter - radius * Math.cos(angle * Math.PI /180);

        numberElement.style.left = `${x}px`;
        numberElement.style.top = `${y}px`;

        clockFace.appendChild(numberElement);
    }

    clockFace.appendChild(hourHand);
    clockFace.appendChild(minuteHand);
    clockFace.appendChild(secondHand);
    clockFace.appendChild(center);

    return {
        element: clockFace,
        hourHand: hourHand,
        minuteHand: minuteHand,
        secondHand: secondHand,
    };
}

function createHostClock() {
    
    hostContainer.innerHTML = "";

    if (!host) return;

    const card = document.createElement("div");
    card.classList.add("friend-card", "host-card");

    const heading = document.createElement("h2");
    heading.textContent = host.name || host.city;

    const location = document.createElement("p");
    location.textContent = host.city + ", " + host.country;

    const hostLabel = document.createElement("p");
    hostLabel.textContent = "Host/Leader";

    const time = document.createElement("h2");
    time.classList.add("friend-time");

    time.title = "click to change host time";
    time.style.cursor = "pointer";

    time.addEventListener("click", function() {

        const timeInput = document.createElement("input");

        timeInput.type = "time";
        timeInput.classList.add("host-inline-time");

        const currentTime = new Intl.DateTimeFormat("en-GB", {
            timeZone: host.timezone,
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23"
        }).format(masterTimestamp);

        timeInput.value = currentTime;

        time.replaceWith(timeInput);

        timeInput.focus();

        function saveTime() {

            if (!timeInput.isConnected) return;

            if (timeInput.value) {
                masterTimestamp = convertHostTime(
                    host.timezone,
                    timeInput.value
                );
            }

            renderClocks();
        }

        timeInput.addEventListener("keydown", function(event) {

            if (event.key === "Enter") {
                saveTime();
            }

            if (event.key === "Escape") {
                renderClocks();
            }
        });

        timeInput.addEventListener("blur", saveTime);

    });

    const date = document.createElement("p");
    date.classList.add("friend-date");

    const analogClock = createAnalogClock();

    const controls = document.createElement("div");
    controls.classList.add("clock-controls");

    const adjustments = [
        { label: "-1 Hour", amount: -3600000 },
        { label: "+1 Hour", amount: 3600000 },
        { label: "-1 Min", amount: -60000 },
        { label: "+1 Min", amount: 60000 }  
    ];

    adjustments.forEach(function(adjustment) {
        const button = document.createElement("button");
        button.textContent = adjustment.label;
        button.addEventListener("click", function() {
            masterTimestamp += adjustment.amount;
            updateClocks();
        });
        controls.appendChild(button);
    });

    card.appendChild(hostLabel);
    card.appendChild(heading);
    card.appendChild(location);
    card.appendChild(time);
    card.appendChild(date); 
    card.appendChild(analogClock.element);
    card.appendChild(controls);
   

    hostContainer.appendChild(card);
    
    host.timeElement = time;
    host.dateElement = date;
    host.analogClock = analogClock;

}

function createFriendCards() {

    clockContainer.innerHTML = "";
    friends.forEach(function(friend) {
        if (friend === host) return;

        const card = document.createElement("div");
        card.classList.add("friend-card");

        const name = document.createElement("h2");
        name.textContent = friend.name || friend.city;

        const location = document.createElement("p");
        location.textContent = friend.city + ", " + friend.country;
        
        const time = document.createElement("h2");
        time.classList.add("friend-time");

        const date = document.createElement("p");
        date.classList.add("friend-date");

        const analogClock = createAnalogClock();

        const hostButton = document.createElement("button");
        hostButton.textContent = "Make Host";

        hostButton.addEventListener("click", function() {
            host = friend;
            renderClocks();
    });

    const removeButton = document.createElement("button");
    removeButton.textContent = "Remove";

    removeButton.addEventListener("click", function() {
        friends.splice(friends.indexOf(friend), 1);

        if (friend === host) {
            host = friends.length > 0 ? friends[0] : null;
        }
        
        renderClocks();
    });

    card.appendChild(name);
    card.appendChild(location);
    card.appendChild(time);
    card.appendChild(date);
    card.appendChild(analogClock.element);
    card.appendChild(hostButton);
    card.appendChild(removeButton);

    clockContainer.appendChild(card);

    friend.timeElement = time;
    friend.dateElement = date;
    friend.analogClock = analogClock;

});

}

function updateAnalogClocks(clock, timezone) {
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23"
    }).formatToParts(masterTimestamp);

    const values = {};
    parts.forEach(function(part) {
        values[part.type] = Number(part.value);
    });

    const hour = values.hour %12;
    const minute = values.minute;
    const second = values.second;

    const hourAngle = hour * 30 + minute * 0.5;
    const minuteAngle = minute * 6 + second * 0.1;
    const secondAngle = second * 6;

    clock.hourHand.style.transform =
    `translateX(-50%) rotate(${hourAngle}deg)`;

    clock.minuteHand.style.transform =
    `translateX(-50%) rotate(${minuteAngle}deg)`;

    clock.secondHand.style.transform =
    `translateX(-50%) rotate(${secondAngle}deg)`;
}


function updateClocks() {

    if (host) {
        host.timeElement.textContent = formatTime(host.timezone);
        host.dateElement.textContent = formatDate(host.timezone);

        updateAnalogClocks(host.analogClock, host.timezone);
    }

    friends.forEach(function(friend) {
        
        if (friend === host) return;

        if (!friend.timeElement) return;

        friend.timeElement.textContent = formatTime(friend.timezone);
        friend.dateElement.textContent = formatDate(friend.timezone);
        
        updateAnalogClocks(friend.analogClock, friend.timezone);
    });

}

function renderClocks() {

    createHostClock();
    createFriendCards();
    updateClocks();
}

setInterval(function() {

    masterTimestamp += 1000;
    updateClocks();
}, 1000);

setInterval(savePlanner, 1000);

submitCityButton.addEventListener("click", function() {

    const friendName = friendNameInput.value.trim();

    if (!selectedCity) {
        alert("Please search for and select a city!");
        return;
    }

    if (friends.length >= MAX_CITIES) {
        alert("Your group is full!!");
        return;
    }

    const newFriend = {
        name: friendName,
        city: selectedCity.name,
        country: selectedCity.country,
        timezone: selectedCity.timezone
    };

    friends.push(newFriend);
    
    if (!host) {
        host = newFriend;
    }

    masterTimestamp = Date.now();
    renderClocks();

    friendNameInput.value = "";
    cityNameInput.value = "";
    citySuggestions.innerHTML = "";
    selectedCity = null;

    cityForm.style.display = "none";
    addCityContainer.style.display = "flex";

});

function loadPlanner() {

    const savedData = localStorage.getItem("worldHangoutPlanner");
    if (!savedData) return;

    try { 
        const plannerData = JSON.parse(savedData);

        friends.push(...plannerData.friends);

        if (
            plannerData.hostIndex >= 0 &&
            plannerData.hostIndex <friends.length
        ) {
            host = friends[plannerData.hostIndex];
        }
        
        masterTimestamp = 
        plannerData.masterTimestamp + (Date.now() - plannerData.savedAt);

        renderClocks();
    } catch (error) {
        console.error("Could not restore saved planner:", error);
    }
}

loadPlanner();