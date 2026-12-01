let movies = [];
let savedmovies = JSON.parse(localStorage.getItem("movies"));
if(savedmovies) {
    movies = savedmovies
}
else{
    movies = [];
}

let form = document.getElementById("form1");
let Title = document.getElementById("title");
let  Genre = document.getElementById("genre");
let Year = document.getElementById("year");
let Rate = document.getElementById("rating");
let Button = document.getElementById("btnn");
let Films = document.getElementById("filmms");
let Film1 = document.getElementById("filmm1");
let error1 = document.getElementById("errortitle");
let totalmovies = document.getElementById("total");
let cardone = document.getElementById("card1");
let avgrate = document.getElementById("avgrate");
let cardthree = document.getElementById("card3");
let watch = document.getElementById("watch");
let cardtwo = document.getElementById("card2");
let searchtitle = document.getElementById("searchtitle");
let searchgenere = document.getElementById("searchgenres");
let searchrating = document.getElementById("searchrating");

function posterUrl(posterPath, size = "_m") {
    if (!posterPath) {
        return "https://wsrv.nl/?url=https://simkl.in/poster_no_pic_c.png";
    }
    return `https://wsrv.nl/?url=https://simkl.in/posters/${posterPath}${size}.webp&q=90`;
}

function updates() {
    cardone.innerHTML= movies.length;

    let watch = movies.filter(function(movie) {
        return movie.watched === true;
    });
    cardtwo.innerHTML = watch.length;

    if(movies.length >=1)
    {
        let avg = movies.reduce(function(sum,Movie) {
        return sum + Number(Movie.Rate);
    }, 0);
       let Avgrate = avg / movies.length;
       cardthree.innerHTML = `${Avgrate}`;
    }
    else {
       cardthree.innerHTML = `${0}`;
    }
}


function displaymovies(arr) {
    Films.innerHTML = "";
    arr.forEach(function(Movie) {
    let card = document.createElement("div")
    card.classList.add("film1");
    // ---- poster ----
    let poster = document.createElement("img");
    poster.classList.add("poster");
    poster.src = posterUrl(Movie.Poster);
    poster.alt = Movie.Title;
    poster.loading = "lazy";
    poster.addEventListener("error", function () {
        poster.src = "https://wsrv.nl/?url=https://simkl.in/poster_no_pic_c.png";
    });
    card.appendChild(poster);

    let title1 = document.createElement("p");
    title1.textContent = "Title:" + " " + Movie.Title;

    let genre1 = document.createElement("p");
    genre1.textContent ="Genre:" + " " + Movie.Genre;

    let year1 = document.createElement("p");
    year1.textContent ="Year:" + " " + Movie.Year;

    let rate1 = document.createElement("p");
    rate1.textContent ="Rate:" + " " + Movie.Rate;

    let btn1 = document.createElement("button")
     btn1.textContent = "Mark as watched";
     if(Movie.watched === true) 
     {
       btn1.textContent = "watched";
        btn1.style.color = "green";
     }

     let btn2 = document.createElement("button")
     btn2.textContent = "Delete";

     card.appendChild(title1);
     card.appendChild(genre1);
     card.appendChild(year1);
     card.appendChild(rate1);
     card.appendChild(btn1);
     card.appendChild(btn2);
     Films.appendChild(card);

    btn1.addEventListener("click" , function() {
    Movie.watched = true;
     localStorage.setItem("movies", JSON.stringify(movies));
    btn1.textContent = "Watched";
    btn1.style.color = "green";
    });

    btn2.addEventListener("click",function() {
    let element = confirm("Are you sure?");

    if(element) 
    {
      card.remove();
      alert("Movie is deleted");
      movies = movies.filter(function(item) {
        return item.Title != Movie.Title;
      });
      localStorage.setItem("movies", JSON.stringify(movies));
    }
    else
    {
      alert("Movie is not deleted");
    }
    updates();
    });
 });
}

form.addEventListener("submit" , (event) => {

    event.preventDefault();

    if(Title.value.trim().length < 2)
    {
        error1.textContent = "Title must be at least 2";
        return;
    }

    if(movies.some(function(Movie) {
         return Movie.Title.toLowerCase() === Title.value.trim().toLowerCase();

    })) {
        error1.textContent = "The same title cannot be added twice";
        return;
    }

    let movietitle = Title.value.trim();
    let moviegenre = Genre.value;
    let movieyear = Year.value;
    let movierate = Rate.value;

    let newmovie = {
        Title : movietitle,
        Genre : moviegenre,
        Year : movieyear,
        Rate : movierate,
        Poster : null,
        watched : false,
    };
    movies.push(newmovie);
    updates();
    localStorage.setItem("movies",JSON.stringify(movies));
    displaymovies(movies);
});


searchtitle.addEventListener("input" , function () {
    let sertitle = searchtitle.value.trim();
    let filter1 = movies.filter(function(item1) {
        return item1.Title.toLowerCase().includes(sertitle.toLowerCase());
    })
        displaymovies(filter1);
});

searchgenere.addEventListener("change",function() {
    let sergenre = searchgenere.value;
    let filter2 = movies.filter(function(item2) {
        return item2.Genre === sergenre;
    })
    displaymovies(filter2);
});

searchrating.addEventListener("change",function() {
    let serrating = searchrating.value;
    let filter3 = movies.filter(function(item3) {
        return item3.Rate === serrating;
    })
    displaymovies(filter3);
});


displaymovies(movies);
updates();

