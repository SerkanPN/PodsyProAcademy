// Pre-resolved official IMDb IDs & CORS-enabled m.media-amazon.com 3:4 poster URLs
// Enables instant movie poster artwork in both hosted and standalone single-HTML builds.
export interface PresetPosterEntry {
  imdbId: string;
  posterUrl: string;
}

export const IMDB_PRESET_POSTERS: Record<string, PresetPosterEntry> = {
  "goodfellas::1990": {
    "imdbId": "tt0099685",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BN2E5NzI2ZGMtY2VjNi00YTRjLWI1MDUtZGY5OWU1MWJjZjRjXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "interstellar::2014": {
    "imdbId": "tt0816692",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYzdjMDAxZGItMjI2My00ODA1LTlkNzItOWFjMDU5ZDJlYWY3XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the godfather::1972": {
    "imdbId": "tt0068646",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNGEwYjgwOGQtYjg5ZS00Njc1LTk2ZGEtM2QwZWQ2NjdhZTE5XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "12 angry men::1957": {
    "imdbId": "tt0050083",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYjE4NzdmOTYtYjc5Yi00YzBiLWEzNDEtNTgxZGQ2MWVkN2NiXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "inception::2010": {
    "imdbId": "tt1375666",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjAxMzY3NjcxNF5BMl5BanBnXkFtZTcwNTI5OTM0Mw@@._V1_SX360_.jpg"
  },
  "parasite::2019": {
    "imdbId": "tt6751668",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYjk1Y2U4MjQtY2ZiNS00OWQyLWI3MmYtZWUwNmRjYWRiNWNhXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "pulp fiction::1994": {
    "imdbId": "tt0110912",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYTViYTE3ZGQtNDBlMC00ZTAyLTkyODMtZGRiZDg0MjA2YThkXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "spirited away::2001": {
    "imdbId": "tt0245429",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNTEyNmEwOWUtYzkyOC00ZTQ4LTllZmUtMjk0Y2YwOGUzYjRiXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the lord of the rings: the return of the king::2003": {
    "imdbId": "tt0167260",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTZkMjBjNWMtZGI5OC00MGU0LTk4ZTItODg2NWM3NTVmNWQ4XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the shawshank redemption::1994": {
    "imdbId": "tt0111161",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMDAyY2FhYjctNDc5OS00MDNlLThiMGUtY2UxYWVkNGY2ZjljXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the dark knight::2008": {
    "imdbId": "tt0468569",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTMxNTMwODM0NF5BMl5BanBnXkFtZTcwODAyMTk2Mw@@._V1_SX360_.jpg"
  },
  "schindler’s list::1993": {
    "imdbId": "tt0108052",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNjM1ZDQxYWUtMzQyZS00MTE1LWJmZGYtNGUyNTdlYjM3ZmVmXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "se7en::1995": {
    "imdbId": "tt0114369",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BY2IzNzMxZjctZjUxZi00YzAxLTk3ZjMtODFjODdhMDU5NDM1XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "seven samurai::1954": {
    "imdbId": "tt0047478",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZjliMWExOTMtZDQ3ZS00NWU3LWIyN2EtMjllNzk3ZTNlYzg4XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the silence of the lambs::1991": {
    "imdbId": "tt0102926",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNDdhOGJhYzctYzYwZC00YmI2LWI0MjctYjg4ODdlMDExYjBlXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "city of god::2002": {
    "imdbId": "tt0317248",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYjY4NGI5OTUtY2ZlZS00Zjk4LTk5N2MtN2JmYWVjNGNmMGRlXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the matrix::1999": {
    "imdbId": "tt0133093",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BN2NmN2VhMTQtMDNiOS00NDlhLTliMjgtODE2ZTY0ODQyNDRhXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "cinema paradiso::1988": {
    "imdbId": "tt0095765",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTljNzc4YWEtYTZlMS00ODMyLWIwMTAtNWQxY2VkMDEwYTk5XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "casablanca::1942": {
    "imdbId": "tt0034583",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNWEzN2U1YTYtYTQyMS00NTVkLWE2NGQtZWFlMmM0MDNjMmRiXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "whiplash::2014": {
    "imdbId": "tt2582802",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMDFjOWFkYzktYzhhMC00NmYyLTkwY2EtYjViMDhmNzg0OGFkXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "rear window::1954": {
    "imdbId": "tt0047396",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BODZhOWI1ODgtMzdiOS00YjNkLTgwOGUtYmIyZDg5ZmQwMzQ1XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "life is beautiful::1997": {
    "imdbId": "tt0118799",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZTBhOGYzZjQtYzE0Mi00MGIwLWE0MWYtNzMxNTM2OTFkM2NjXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "it’s a wonderful life::1946": {
    "imdbId": "tt0038650",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMDM4OWFhYjEtNTE5Yy00NjcyLTg5N2UtZDQwNDZlYjlmNDU5XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the prestige::2006": {
    "imdbId": "tt0482571",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BOTZkZjUwZjgtZjk2MS00OWFkLWI0NmItNjUxN2U5YTMzODU4XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "2001: a space odyssey::1968": {
    "imdbId": "tt0062622",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNjU0NDFkMTQtZWY5OS00MmZhLTg3Y2QtZmJhMzMzMWYyYjc2XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "apocalypse now::1979": {
    "imdbId": "tt0078788",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZDhiMTljYjYtODc1Yy00MmEwLTg2OTYtYmE1YTRmNDE4MmEwXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the departed::2006": {
    "imdbId": "tt0407887",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTI1MTY2OTIxNV5BMl5BanBnXkFtZTYwNjQ4NjY3._V1_SX360_.jpg"
  },
  "chinatown::1974": {
    "imdbId": "tt0071315",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNmRmZTE0NmUtZjhiZi00MzQ3LTk3ZjctN2Q3ODYzY2U3MDk3XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "alien::1979": {
    "imdbId": "tt0078748",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BN2NhMDk2MmEtZDQzOC00MmY5LThhYzAtMDdjZGFjOGZjMjdjXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "sunset boulevard::1950": {
    "imdbId": "tt0043014",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTU0NTkyNzYwMF5BMl5BanBnXkFtZTgwMDU0NDk5MTI@._V1_SX360_.jpg"
  },
  "blade runner::1982": {
    "imdbId": "tt0083658",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BOWQ4YTBmNTQtMDYxMC00NGFjLTkwOGQtNzdhNmY1Nzc1MzUxXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "memento::2000": {
    "imdbId": "tt0209144",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMGQ3Y2Q4NjktN2E4Ny00Y2Q2LTliZDUtZTNiNjRhY2I0NGIyXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "taxi driver::1976": {
    "imdbId": "tt0075314",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZDNhMGYwM2UtMTdlZS00MGQ1LWI2YzAtODY5YWI1MjYyNzRmXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "gladiator::2000": {
    "imdbId": "tt0172495",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYWQ4YmNjYjEtOWE1Zi00Y2U4LWI4NTAtMTU0MjkxNWQ1ZmJiXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "dr. strangelove::1964": {
    "imdbId": "tt0057012",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjFjYzBlOTktMTI2OS00ZWVhLTgxMDUtNzAwODY2NmI3YTAzXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the shining::1980": {
    "imdbId": "tt0081505",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNmM5ZThhY2ItOGRjOS00NzZiLWEwYTItNDgyMjFkOTgxMmRiXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "vertigo::1958": {
    "imdbId": "tt0052357",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNzEyZTUxMWItMGVhYy00Y2NlLTljYTMtYzBmMzI1YmUyMDBkXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "moonlight::2016": {
    "imdbId": "tt4975722",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNzQxNTIyODAxMV5BMl5BanBnXkFtZTgwNzQyMDA3OTE@._V1_SX360_.jpg"
  },
  "fargo::1996": {
    "imdbId": "tt0116282",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNjg4MWE0MjEtODFhNy00MjA5LTg5ODktMzgwNWFmZTAwNjBlXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "there will be blood::2007": {
    "imdbId": "tt0469494",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjAxODQ4MDU5NV5BMl5BanBnXkFtZTcwMDU4MjU1MQ@@._V1_SX360_.jpg"
  },
  "in the mood for love::2000": {
    "imdbId": "tt0118694",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BN2Q4NjllMDgtOTk2Zi00YzM1LWJmOTMtNmRiZDgyZGJmMjQzXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the apartment::1960": {
    "imdbId": "tt0053604",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNDdhMzVhOWQtNDU2Mi00ZmZmLWJiZDMtY2QxMjhjY2Y1ZTI5XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "portrait of a lady on fire::2019": {
    "imdbId": "tt8613070",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZjJlYWJlYmMtNjMyMS00ZDgxLTlmNjAtOTJhMzBiZWM5N2VmXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "citizen kane::1941": {
    "imdbId": "tt0033467",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYjk1ZDJlMmUtOWQ0Zi00MDM5LTk1OGYtODczNjFmMGYwZGVkXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "psycho::1960": {
    "imdbId": "tt0054215",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYjZhMzFiZjItODA3ZC00MmRhLWIzMGYtMmVjOWUwYTA3MTRjXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "no country for old men::2007": {
    "imdbId": "tt0477348",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjA5Njk3MjM4OV5BMl5BanBnXkFtZTcwMTc5MTE1MQ@@._V1_SX360_.jpg"
  },
  "singin’ in the rain::1952": {
    "imdbId": "tt0045152",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMGQzZDFjZWUtZDU4ZS00ZjM3LTgyYmItYjA3YmIwYzRkZWY3XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the big lebowski::1998": {
    "imdbId": "tt0118715",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BY2E3OWQ5OWYtYTRkMC00NjVjLWIzZDQtNmRmM2ZiYTIyYmYxXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "arrival::2016": {
    "imdbId": "tt2543164",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTExMzU0ODcxNDheQTJeQWpwZ15BbWU4MDE1OTI4MzAy._V1_SX360_.jpg"
  },
  "eternal sunshine of the spotless mind::2004": {
    "imdbId": "tt0338013",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTY4NzcwODg3Nl5BMl5BanBnXkFtZTcwNTEwOTMyMw@@._V1_SX360_.jpg"
  },
  "pan’s labyrinth::2006": {
    "imdbId": "tt0457430",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BOTc1NTAxMWItMWFlNy00MmU2LTkwMTMtNzMwOTg5OTQ5YTFiXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "get out::2017": {
    "imdbId": "tt5052448",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjUxMDQwNjcyNl5BMl5BanBnXkFtZTgwNzcwMzc0MTI@._V1_SX360_.jpg"
  },
  "memories of murder::2003": {
    "imdbId": "tt0353969",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYmRjOWE5NmMtYTdkYS00ODFlLWJiMTMtYzE2NDZlZjlkZDQ0XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "amélie::2001": {
    "imdbId": "tt0275191",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNjhmNWY0ODMtYzZjYy00Y2YxLWJmMzMtNmY4ZTk0NDUyZTQ0XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "everything everywhere all at once::2022": {
    "imdbId": "tt6710474",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BOWNmMzAzZmQtNDQ1NC00Nzk5LTkyMmUtNGI2N2NkOWM4MzEyXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the grand budapest hotel::2014": {
    "imdbId": "tt2278388",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMzM5NjUxOTEyMl5BMl5BanBnXkFtZTgwNjEyMDM0MDE@._V1_SX360_.jpg"
  },
  "oldboy::2003": {
    "imdbId": "tt0364569",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTAwNzNjYWItZmI0Ni00ZTcyLWIwNWMtZjlmNGMxZTEyYTJmXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "dune: part two::2024": {
    "imdbId": "tt15239678",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNTc0YmQxMjEtODI5MC00NjFiLTlkMWUtOGQ5NjFmYWUyZGJhXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "mad max: fury road::2015": {
    "imdbId": "tt1392190",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZDRkODJhOTgtOTc1OC00NTgzLTk4NjItNDgxZDY4YjlmNDY2XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "past lives::2023": {
    "imdbId": "tt13238346",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYjQyMTNhNjUtN2VmYy00NWRhLTkwOTctMGVmNTBmNDIxYjZhXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the social network::2010": {
    "imdbId": "tt1285016",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjlkNTE5ZTUtNGEwNy00MGVhLThmZjMtZjU1NDE5Zjk1NDZkXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "drive::2011": {
    "imdbId": "tt0780504",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYTFmNTFlOTAtNzEyNi00MWU2LTg3MGEtYjA2NWY3MDliNjlkXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "la la land::2016": {
    "imdbId": "tt3783958",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMDllYjliOTUtMDJjZC00ODIzLWJmNGMtOWI2NzQxMjA2NzdlXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "zodiac::2007": {
    "imdbId": "tt0443706",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNDFkMTRkZmQtM2I0NC00NjJjLWJlMDctNTNiZWYxYzhjZDZiXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "her::2013": {
    "imdbId": "tt1798709",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjA1Nzk0OTM2OF5BMl5BanBnXkFtZTgwNjU2NjEwMDE@._V1_SX360_.jpg"
  },
  "requiem for a dream::2000": {
    "imdbId": "tt0180093",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BN2ZlMjIzZjctYzA2My00ZWYyLWI4ZjctMGI2NWYyNzFiZjAwXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "dead poets society::1989": {
    "imdbId": "tt0097165",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMDYwNGVlY2ItMWYxMS00YjZiLWE5MTAtYWM5NWQ2ZWJjY2Q3XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "good will hunting::1997": {
    "imdbId": "tt0119217",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNDdjZGQ5YzEtNTc2My00Mjc0LWFlMTctYzkwMzZlNzdiZWYzXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "trainspotting::1996": {
    "imdbId": "tt0117951",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYmVkNGJkMzQtYWQwOS00OTZmLThjODQtZjNjNzllYzRiNTE0XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "american beauty::1999": {
    "imdbId": "tt0169547",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMDI1MDE0OTMtMmI2MS00Yjc2LTg2MTItMWExYTg5NzA1OGUzXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the truman show::1998": {
    "imdbId": "tt0120382",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNzA3ZjZlNzYtMTdjMy00NjMzLTk5ZGYtMTkyYzNiOGM1YmM3XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "fight club::1999": {
    "imdbId": "tt0137523",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BOTgyOGQ1NDItNGU3Ny00MjU3LTg2YWEtNmEyYjBiMjI1Y2M5XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "l.a. confidential::1997": {
    "imdbId": "tt0119488",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BODdiMjY1OGYtNDk0NC00NGQ1LWI4MDItOTJhMTM0YjE1YTAzXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "raiders of the lost ark::1981": {
    "imdbId": "tt0082971",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BOGNhMjg2ZjgtYzk4Ni00MTViLTg1MmUtYzM2MDZiYjZlMmU3XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "heat::1995": {
    "imdbId": "tt0113277",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTkxYjU1OTMtYWViZC00ZjAzLWI3MDktZGQ2N2VmMjVjNDRlXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "jaws::1975": {
    "imdbId": "tt0073195",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYjViNDQzNmUtYzkxZi00NTk5LTljMmItYjJlZmZkODIxNjU1XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "jurassic park::1993": {
    "imdbId": "tt0107290",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjM2MDgxMDg0Nl5BMl5BanBnXkFtZTgwNTM2OTM5NDE@._V1_SX360_.jpg"
  },
  "the usual suspects::1995": {
    "imdbId": "tt0114814",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BOTE5MDUxZDUtZWZmZC00NDVmLWFhOGQtNWI2YTc4NzY3MGQ0XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "raging bull::1980": {
    "imdbId": "tt0081398",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjlkYmYyZWQtNTZkOS00ZjA0LWEwNWUtNzE2ZGNiYjg0MjA2XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "a clockwork orange::1971": {
    "imdbId": "tt0066921",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTY3MjM1Mzc4N15BMl5BanBnXkFtZTgwODM0NzAxMDE@._V1_SX360_.jpg"
  },
  "back to the future::1985": {
    "imdbId": "tt0088763",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZmM3ZjE0NzctNjBiOC00MDZmLTgzMTUtNGVlOWFlOTNiZDJiXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "one flew over the cuckoo’s nest::1975": {
    "imdbId": "tt0073486",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYjBkMjgzMzYtNzRiMS00NDc3LWE4YTUtZjYxYjZhNjNhYzhhXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the godfather part ii::1974": {
    "imdbId": "tt0071562",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMDIxMzBlZDktZjMxNy00ZGI4LTgxNDEtYWRlNzRjMjJmOGQ1XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "lawrence of arabia::1962": {
    "imdbId": "tt0056172",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYjY0YTQ1OTAtYjEyNy00NTQ4LThlMTQtM2QwYTVhYWFhNjU5XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "come and see::1985": {
    "imdbId": "tt0091251",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNDlkZmVkZDAtZGFmMS00OWIzLWJkY2YtNWE5NjNhNjhiZGE3XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "harakiri::1962": {
    "imdbId": "tt0056058",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZThiZjU5ZDQtZDI4Mi00ZGYyLTkzOTktYmIzZTFlZTkxYzg5XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "stalker::1979": {
    "imdbId": "tt0079944",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMDIzMDRiYjgtM2U1Yy00MjlhLTliODMtM2E5NDI5Njc3YmZkXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "persona::1966": {
    "imdbId": "tt0060827",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYTRhNzkzMDktZDNlNi00MDIwLWFiNjAtNTlmYjZjYWZlMTEzXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "bicycle thieves::1948": {
    "imdbId": "tt0040522",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjIzMzAyMzg1Nl5BMl5BanBnXkFtZTgwMzMyNzk0MTE@._V1_SX360_.jpg"
  },
  "before sunrise::1995": {
    "imdbId": "tt0112471",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZDZhZmI1ZTUtYWI3NC00NTMwLTk3NWMtNDc0OGNjM2I0ZjlmXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "toy story::1995": {
    "imdbId": "tt0114709",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZTA3OWVjOWItNjE1NS00NzZiLWE1MjgtZDZhMWI1ZTlkNzYwXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "8½::1963": {
    "imdbId": "tt0056801",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNmI4YWJlYzAtNGU5MS00NTljLThhN2QtNzMwMWM4NTA0ODNlXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "princess mononoke::1997": {
    "imdbId": "tt0119698",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZTcyN2Y0MDYtMGI1NC00MWQ1LWFhZGMtN2U4NTcxZGYyNjljXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "tokyo story::1953": {
    "imdbId": "tt0046438",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BODdkNzcxZjItMDU2Yy00Y2JlLWFkYTQtNzIwM2Q4MWU5MTU2XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "chungking express::1994": {
    "imdbId": "tt0109424",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNDQ4ZmYxODctZDVlZC00OTcxLWJjOGItZjRlMzk4MDA1Yjg1XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "wall·e::2008": {
    "imdbId": "tt0910970",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjExMTg5OTU0NF5BMl5BanBnXkFtZTcwMjMxMzMzMw@@._V1_SX360_.jpg"
  },
  "ratatouille::2007": {
    "imdbId": "tt0382932",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTMzODU0NTkxMF5BMl5BanBnXkFtZTcwMjQ4MzMzMw@@._V1_SX360_.jpg"
  },
  "anatomy of a fall::2023": {
    "imdbId": "tt17009710",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYTk3MjFkZmQtMThiYi00N2JhLTk2YzItZTE5ZGUxZTIyZDVkXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "into the spider-verse::2018": {
    "imdbId": "tt4633694",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjMwNDkxMTgzOF5BMl5BanBnXkFtZTgwNTkwNTQ3NjM@._V1_SX360_.jpg"
  },
  "oppenheimer::2023": {
    "imdbId": "tt15398776",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BN2JkMDc5MGQtZjg3YS00NmFiLWIyZmQtZTJmNTM5MjVmYTQ4XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "about time::2013": {
    "imdbId": "tt2194499",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTA1ODUzMDA3NzFeQTJeQWpwZ15BbWU3MDgxMTYxNTk@._V1_SX360_.jpg"
  },
  "when harry met sally...::1989": {
    "imdbId": "tt0098635",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjE0ODEwNjM2NF5BMl5BanBnXkFtZTcwMjU2Mzg3NA@@._V1_SX360_.jpg"
  },
  "notting hill::1999": {
    "imdbId": "tt0125439",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZjY3YWI5OTMtYTdlNy00ZTZiLWEwYjItN2M1MGVkMDM4ZDExXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "pride & prejudice::2005": {
    "imdbId": "tt0414387",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMmZiNTU4N2UtNjAwOS00MmMwLTkwOTUtMWZhZTliZDg1ZjM2XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the princess bride::1987": {
    "imdbId": "tt0093779",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjFiOTEyNGMtN2E4MC00ZjZlLTk3ZDQtNTU1ZGNiZTA1MzJlXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "palm springs::2020": {
    "imdbId": "tt9484998",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BY2VkNGY0MTMtMjEzZi00OThkLWJiOTMtNGU4ZGNjZDE5ZGIyXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "before sunset::2004": {
    "imdbId": "tt0381681",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTQ1MjAwNTM5Ml5BMl5BanBnXkFtZTYwNDM0MTc3._V1_SX360_.jpg"
  },
  "eternal sunshine::2004": {
    "imdbId": "tt0338013",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTY4NzcwODg3Nl5BMl5BanBnXkFtZTcwNTEwOTMyMw@@._V1_SX360_.jpg"
  },
  "10 things i hate about you::1999": {
    "imdbId": "tt0147800",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BOTQwYmRhNGQtODI2Mi00ZTRlLTk0Y2QtY2NkNjE1MGNhNTgwXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "set it up::2018": {
    "imdbId": "tt5304992",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTk0MDUyMzA1OF5BMl5BanBnXkFtZTgwNzA4NzE1NTM@._V1_SX360_.jpg"
  },
  "the notebook::2004": {
    "imdbId": "tt0332280",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZjE0ZjgzMzYtMTAxYi00NGMzLThmZDktNzFlMzA2MWRmYWQ0XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "rye lane::2023": {
    "imdbId": "tt15893750",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNDIzZmIwZDYtOGI5Mi00ZTcxLTg3YWQtYWNiY2NmNDRkMzNlXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "call me by your name::2017": {
    "imdbId": "tt5726616",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNDk3NTEwNjc0MV5BMl5BanBnXkFtZTgwNzYxNTMwMzI@._V1_SX360_.jpg"
  },
  "500 days of summer::2009": {
    "imdbId": "tt1022603",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTk5MjM4OTU1OV5BMl5BanBnXkFtZTcwODkzNDIzMw@@._V1_SX360_.jpg"
  },
  "crazy, stupid, love::2011": {
    "imdbId": "tt1570728",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTg2MjkwMTM0NF5BMl5BanBnXkFtZTcwMzc4NDg2NQ@@._V1_SX360_.jpg"
  },
  "roman holiday::1953": {
    "imdbId": "tt0046250",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMGE5MTA2NDUtYTQ3Yi00YzM4LWJlODItNDE1ZTRjYjY0M2E5XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "midnight in paris::2011": {
    "imdbId": "tt1605783",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTM4NjY1MDQwMl5BMl5BanBnXkFtZTcwNTI3Njg3NA@@._V1_SX360_.jpg"
  },
  "silver linings playbook::2012": {
    "imdbId": "tt1045658",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTM2MTI5NzA3MF5BMl5BanBnXkFtZTcwODExNTc0OA@@._V1_SX360_.jpg"
  },
  "sing street::2016": {
    "imdbId": "tt3544112",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjEzODA3MDcxMl5BMl5BanBnXkFtZTgwODgxNDk3NzE@._V1_SX360_.jpg"
  },
  "moonrise kingdom::2012": {
    "imdbId": "tt1748122",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTEwMTc3NDkzOTJeQTJeQWpwZ15BbWU3MDI4NTAwNzc@._V1_SX360_.jpg"
  },
  "the holiday::2006": {
    "imdbId": "tt0457939",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZmEwNDg0M2QtMDdiNy00YTliLTk4ZjctOThjZjczODVmMTdkXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "love actually::2003": {
    "imdbId": "tt0314331",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYWRlZjcwYTgtYWJkOS00MGYwLTk3Y2ItNmU4NTg5Nzg2YTQ2XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "once::2007": {
    "imdbId": "tt1346294",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZTljNGM5OGUtNGQzZC00ZmEwLWE1ZjItZmRmZDc0MzhmMThhXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "to all the boys i’ve loved::2018": {
    "imdbId": "tt3846674",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjQ3NjM5MTAzN15BMl5BanBnXkFtZTgwODQzMDAwNjM@._V1_SX360_.jpg"
  },
  "you’ve got mail::1998": {
    "imdbId": "tt0128853",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BN2FhMWRiODYtMTQwMy00OTE2LTlhZjMtNWRmYmIyZjYwYTk1XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "clueless::1995": {
    "imdbId": "tt0112697",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTgwYjQ1NDktOTcwNi00MWZhLTliYWQtZDg5NjZhY2U5ZTNlXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "bridget jones’s diary::2001": {
    "imdbId": "tt0243155",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNTM1MTFiNDEtMGYzZC00MjM5LWEwMWMtN2VhNjg1MTEzOTg3XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "sleepless in seattle::1993": {
    "imdbId": "tt0108160",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMzYwNzNlYWEtY2NiMC00Y2ZkLWFmYzUtYWU4ZTQ5YTAyNTZmXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "groundhog day::1993": {
    "imdbId": "tt0107048",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BOWE3MjQ3ZDAtNDQ2MC00YjBjLTk0ZWYtNjQ0YzQ4YWE3YTEyXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "pretty woman::1990": {
    "imdbId": "tt0100405",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNjk2ODQzNDYxNV5BMl5BanBnXkFtZTgwMTcyNDg4NjE@._V1_SX360_.jpg"
  },
  "always be my maybe::2019": {
    "imdbId": "tt7374948",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZjUxMDEzMWItN2Y2OS00ZTNmLThhYTEtZDAzYWFiMzQ0MTlkXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "crazy rich asians::2018": {
    "imdbId": "tt3104988",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTYxNDMyOTAxN15BMl5BanBnXkFtZTgwMDg1ODYzNTM@._V1_SX360_.jpg"
  },
  "dirty dancing::1987": {
    "imdbId": "tt0092890",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZmIwZjA1NzUtNTA0OS00OWMyLWE5MzctM2RjOWYxZjQyZDdmXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "ghost::1990": {
    "imdbId": "tt0099653",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZjkwOWM2MWMtMWE1YS00MTBlLTg1ODctYTI3M2I0NGIxMGYyXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the thing::1982": {
    "imdbId": "tt0084787",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYTA3NDU5MWEtNTk4Yy00ZDNkLThmZTQtMjU3ZGVhYzAyMzU4XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "punch-drunk love::2002": {
    "imdbId": "tt0272338",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZTYyMTQ2MDAtMzYzYS00YjZiLWJiNDUtZjEwNzM4YzE1ZDhhXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "titanic::1997": {
    "imdbId": "tt0120338",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYzYyN2FiZmUtYWYzMy00MzViLWJkZTMtOGY1ZjgzNWMwN2YxXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the big sick::2017": {
    "imdbId": "tt5462602",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYWQ4MWVkMTMtOTE4YS00Y2VmLWE5Y2YtMWJkOTMwZjIyZjY4XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the shape of water::2017": {
    "imdbId": "tt5580390",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BOGFlMTM2MTgtZDdlMy00ZDZlLWFjOTUtZDMzMGEwNmNiMWY0XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "brooklyn::2015": {
    "imdbId": "tt2381111",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMzE4MDk5NzEyOV5BMl5BanBnXkFtZTgwNDM4NDA3NjE@._V1_SX360_.jpg"
  },
  "hereditary::2018": {
    "imdbId": "tt7784604",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNTEyZGQwODctYWJjZi00NjFmLTg3YmEtMzlhNjljOGZhMWMyXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "atonement::2007": {
    "imdbId": "tt0783233",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZmQ5ZjZlMzMtODA1ZS00NTNiLWIzOTYtOTQyYjQ2YWQxMTA1XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the exorcist::1973": {
    "imdbId": "tt0070047",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZjg3YjE4ZjAtYTdmYS00ZTBkLWE1ZjgtNzAzODUwNzRiYjlmXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "halloween::1978": {
    "imdbId": "tt0077651",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMzZiNTdiYTgtYjNkMS00MmJmLWEwZGQtNmY0NGJkMGE0YmYzXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "a nightmare on elm street::1984": {
    "imdbId": "tt0087800",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNTZmN2VlMWMtMTdlMi00NDBhLWIyODMtODEwMzM0ODMwMWYwXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the witch::2015": {
    "imdbId": "tt4263482",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTUyNzkwMzAxOF5BMl5BanBnXkFtZTgwMzc1OTk1NjE@._V1_SX360_.jpg"
  },
  "dawn of the dead::1978": {
    "imdbId": "tt0077402",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYmVkMmU4ZjItY2FiYS00MmRhLWIzNmYtODMwODFmZGY4ZjNhXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the texas chain saw massacre::1974": {
    "imdbId": "tt0072271",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYjE1MGJkMjUtY2VkNi00N2U1LWI2NWEtMDExNGYzYjRkZTM0XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "it follows::2014": {
    "imdbId": "tt3235888",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNGZiYWRiYjAtODU0NS00YzAzLTk2MzQtZGVlMzVjM2M3MGQ3XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "scream::1996": {
    "imdbId": "tt0117571",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjA2NjU5MTg5OF5BMl5BanBnXkFtZTgwOTkyMzQxMDE@._V1_SX360_.jpg"
  },
  "the babadook::2014": {
    "imdbId": "tt2321549",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTk0NzMzODc2NF5BMl5BanBnXkFtZTgwOTYzNTM1MzE@._V1_SX360_.jpg"
  },
  "midsommar::2019": {
    "imdbId": "tt8772262",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMzQxNzQzOTQwM15BMl5BanBnXkFtZTgwMDQ2NTcwODM@._V1_SX360_.jpg"
  },
  "the conjuring::2013": {
    "imdbId": "tt1457767",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTM3NjA1NDMyMV5BMl5BanBnXkFtZTcwMDQzNDMzOQ@@._V1_SX360_.jpg"
  },
  "rosemary’s baby::1968": {
    "imdbId": "tt0063522",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNDlhMDI3OTQtNTBkYy00NWQ5LWJmNWEtZGQwYzZlMTQ4MDI1XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "night of the living dead::1968": {
    "imdbId": "tt0063350",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZGMyZTA0MWEtZjczMS00ZDE5LTk1OTQtNmIxNGYzNDA2NDVhXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the lighthouse::2019": {
    "imdbId": "tt7984734",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTI4MjFhMjAtNmQxYi00N2IxLWJjMGEtYWY1YmU3OTQ0Zjk3XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "saw::2004": {
    "imdbId": "tt0387564",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZTE5MzFlMTktMzBkOC00ZjMxLThmOTAtOGU3ZGEwZGRlNDdjXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "suspiria::1977": {
    "imdbId": "tt0076786",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZGIyYmI3ZjMtODI3ZC00NGQwLTk3ZGUtYWU4MDE3MzI3ZTk1XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "28 days later::2002": {
    "imdbId": "tt0289043",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYTU3MDQxN2EtNjI5ZC00NDAyLTgwMTctODgxYjRlNWFmOGQyXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "shaun of the dead::2004": {
    "imdbId": "tt0365748",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNzNjZGE4YTUtOWU3OC00Mzg2LThjNWItMzUwYzEwMDgxYmVjXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the cabin in the woods::2011": {
    "imdbId": "tt1259521",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNTUxNzYyMjg2N15BMl5BanBnXkFtZTcwMTExNzExNw@@._V1_SX360_.jpg"
  },
  "the ring::2002": {
    "imdbId": "tt0298130",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNDA2NTg2NjE4Ml5BMl5BanBnXkFtZTYwMjYxMDg5._V1_SX360_.jpg"
  },
  "the blair witch project::1999": {
    "imdbId": "tt0185937",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNGFmYzA5NzktOTc1Ni00YTIxLWJiZTEtNmEyZjBjNDM2MjRlXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "carrie::1976": {
    "imdbId": "tt0074285",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNjMwMDVlZjYtMWRlZS00OTU1LTlmYTQtOGViNTdmYTE0ZjRlXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the descent::2005": {
    "imdbId": "tt0435625",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjA5NzQ1NTgwNV5BMl5BanBnXkFtZTcwNjUxMzUzMw@@._V1_SX360_.jpg"
  },
  "let the right one in::2008": {
    "imdbId": "tt1139797",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNjgxZGFlYjktNjE2NC00YTkzLTlhY2QtNDJmMDhmMGEzOTcwXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "sinister::2012": {
    "imdbId": "tt1922777",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjI5MTg1Njg0Ml5BMl5BanBnXkFtZTcwNzg2Mjc4Nw@@._V1_SX360_.jpg"
  },
  "evil dead ii::1987": {
    "imdbId": "tt0092991",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMGMxMWVhMzAtYWRlOS00YzY1LTlkYTQtYjU5ZDM4MGI1YWFjXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "train to busan::2016": {
    "imdbId": "tt5700672",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BODA3OTM4NWQtMjU1OS00NzA2LTlhZDAtYjU2YjM5MWUxNTdiXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the wailing::2016": {
    "imdbId": "tt5215952",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BODkwMTgxNjA2NF5BMl5BanBnXkFtZTgwMDc0OTcwOTE@._V1_SX360_.jpg"
  },
  "x::2022": {
    "imdbId": "tt13560574",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BODUwYTNhMTMtYWQ5Ny00YTdmLWIxOTAtNDczNzVlYzg2NDFkXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "us::2019": {
    "imdbId": "tt6857112",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMzhkMjFkN2YtODU2Ni00YWYwLWExN2MtOWNjZmQxM2U4YTM5XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "pearl::2022": {
    "imdbId": "tt18925334",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNzk0Y2RlZjItZDUzYi00Y2JhLTk5MzMtNjgzYWFmZmUxN2FmXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "nope::2022": {
    "imdbId": "tt10954984",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BODRlNWRhZWUtMzdlZC00ZDIyLWFhZjMtYTcxNjI1ZDIwODhjXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "it::2017": {
    "imdbId": "tt1396484",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZGZmOTZjNzUtOTE4OS00OGM3LWJiNGEtZjk4Yzg2M2Q1YzYxXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "a quiet place::2018": {
    "imdbId": "tt6644200",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjI0MDMzNTQ0M15BMl5BanBnXkFtZTgwMTM5NzM3NDM@._V1_SX360_.jpg"
  },
  "talk to me::2022": {
    "imdbId": "tt10638522",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BY2I2NzJmY2YtYTM3Ni00ZGJhLThkZTItODFhMzhlZjZkMDQ5XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "nosferatu::1922": {
    "imdbId": "tt0013442",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNmU0YjQ5OTUtZGJiYS00MWY0LTkxYjYtODEyZGJmYjhkNWIxXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "barbarian::2022": {
    "imdbId": "tt15791034",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNWQ5MDgwMzMtNWZhMy00Y2Q4LWI5NTAtODA4MDIzYTExOGQzXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "audition::1999": {
    "imdbId": "tt0235198",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNmRiZjI3ZTctNjZiNC00ZWFhLTkwMTItZGZjYTJlZTBkMjZjXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "blade runner 2049::2017": {
    "imdbId": "tt1856101",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNzA1Njg4NzYxOV5BMl5BanBnXkFtZTgwODk5NjU3MzI@._V1_SX360_.jpg"
  },
  "aliens::1986": {
    "imdbId": "tt0090605",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BN2ZiMmQ0YWItN2IwZS00Y2NhLWE0NzQtNGNiOGFjN2U4MWNmXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "dune::2021": {
    "imdbId": "tt1160419",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNWIyNmU5MGYtZDZmNi00ZjAwLWJlYjgtZTc0ZGIxMDE4ZGYwXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "terminator 2: judgment day::1991": {
    "imdbId": "tt0103064",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNGMyMGNkMDUtMjc2Ni00NWFlLTgyODEtZTY2MzBiZTg0OWZiXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "moon::2009": {
    "imdbId": "tt1182345",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTgzODgyNTQwOV5BMl5BanBnXkFtZTcwNzc0NTc0Mg@@._V1_SX360_.jpg"
  },
  "the omen::1976": {
    "imdbId": "tt0075005",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BOTgxNjY0OTEtYWExOC00OWJiLWEzY2ItNzNjYTY0YjhjNjlhXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the fly::1986": {
    "imdbId": "tt0091064",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BOTBlNTliNTItY2VhNS00MjA5LTllYzItMmQyNGRjYTAyZWQxXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "district 9::2009": {
    "imdbId": "tt1136608",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTM4OTI1OTM5NF5BMl5BanBnXkFtZTcwMzk5MTU1Mg@@._V1_SX360_.jpg"
  },
  "ex machina::2014": {
    "imdbId": "tt0470752",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTUxNzc0OTIxMV5BMl5BanBnXkFtZTgwNDI3NzU2NDE@._V1_SX360_.jpg"
  },
  "poltergeist::1982": {
    "imdbId": "tt0084516",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNzY4MGZkYjgtYTQ2YS00YTlhLWEyMjAtMjZhYzczNTRlM2ZmXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "misery::1990": {
    "imdbId": "tt0100157",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNzY0ODQ3MTMxN15BMl5BanBnXkFtZTgwMDkwNTg4NjE@._V1_SX360_.jpg"
  },
  "children of men::2006": {
    "imdbId": "tt0206634",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMDNkNmNiYzYtYWY0YS00NWEwLTgwMWUtYjM0M2E4Nzk3MzhmXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "akira::1988": {
    "imdbId": "tt0094625",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNzlhZGRmZGEtM2ZjNC00MWRmLTk0MDctYzU1NzAzODIxYzEyXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "dark city::1998": {
    "imdbId": "tt0118929",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTczNDQ3YWUtZTkxNS00MTFlLWE4Y2UtNGIxZTc3ZmEwMzgxXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "twelve monkeys::1995": {
    "imdbId": "tt0114746",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMDQwNDY0M2MtOGFmNy00ZjI5LTkzN2ItMzg5M2IwZTZjY2MyXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "ghost in the shell::1995": {
    "imdbId": "tt0113568",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNzljMjA3MTQtMjM1OS00OGJjLWJiYzctZDRiMTk1NWI5YzQ5XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "coherence::2013": {
    "imdbId": "tt2866360",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNzQ3ODUzNDY2M15BMl5BanBnXkFtZTgwNzg0ODY2MTE@._V1_SX360_.jpg"
  },
  "donnie darko::2001": {
    "imdbId": "tt0246578",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMWE3NTYzZmEtM2U5MS00MDZhLTk2ZTQtZTgzNjg0ZGQ5ZjM0XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "gattaca::1997": {
    "imdbId": "tt0119177",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZjQxNTc3YzQtZDA5ZC00MmM5LWE3NGYtMGE0Yjk3MDYwODVlXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "solaris::1972": {
    "imdbId": "tt0069293",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMzE0MWZjZGEtMTBiNC00Mjk4LTkxN2UtNmNhNjdmNzUyYzJhXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "primer::2004": {
    "imdbId": "tt0390384",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZTRmZDlmNzUtNjM2NS00MjBjLWFmNjQtMTczMWNkZTdiOGZmXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "annihilation::2018": {
    "imdbId": "tt2798920",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTk2Mjc2NzYxNl5BMl5BanBnXkFtZTgwMTA2OTA1NDM@._V1_SX360_.jpg"
  },
  "everything everywhere::2022": {
    "imdbId": "tt6710474",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BOWNmMzAzZmQtNDQ1NC00Nzk5LTkyMmUtNGI2N2NkOWM4MzEyXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "predestination::2014": {
    "imdbId": "tt2397535",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BY2VhODM5OTUtZDJhMi00MTc5LThjNjYtZWY1M2NlNWU0N2NjXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "a.i. artificial intelligence::2001": {
    "imdbId": "tt0212720",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BODA1YjhhZDctM2Y1ZS00ODkyLWFmMTAtZGY5YWEzNzRjYzA1XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "e.t. the extra-terrestrial::1982": {
    "imdbId": "tt0083866",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYTNhNmY0YWMtMTczYi00MTA0LThhMmUtMTIxYzE0Y2QwMzRlXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "under the skin::2013": {
    "imdbId": "tt1441395",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTU1MDEwMDg4Nl5BMl5BanBnXkFtZTgwOTk3NTcxMTE@._V1_SX360_.jpg"
  },
  "looper::2012": {
    "imdbId": "tt1276104",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTg5NTA3NTg4NF5BMl5BanBnXkFtZTcwNTA0NDYzOA@@._V1_SX360_.jpg"
  },
  "the fifth element::1997": {
    "imdbId": "tt0119116",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BODU4ZTE5MWYtNmY2MC00NDkyLTk0NDgtNTk5YjgzMzc4NmQwXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "gravity::2013": {
    "imdbId": "tt1454468",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNjE5MzYwMzYxMF5BMl5BanBnXkFtZTcwOTk4MTk0OQ@@._V1_SX360_.jpg"
  },
  "contact::1997": {
    "imdbId": "tt0118884",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BM2JiYmE1Y2UtNDQ3YS00YTZhLTk5MzAtYzEzMzIyNTM4OTRlXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "sunshine::2007": {
    "imdbId": "tt0448134",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNmExYTA4MGYtNWUwNC00YTZhLWE0YzUtMjI0OGYyMmQ4YTVkXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "edge of tomorrow::2014": {
    "imdbId": "tt1631867",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTc5OTk4MTM3M15BMl5BanBnXkFtZTgwODcxNjg3MDE@._V1_SX360_.jpg"
  },
  "the martian::2015": {
    "imdbId": "tt3659388",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTc2MTQ3MDA1Nl5BMl5BanBnXkFtZTgwODA3OTI4NjE@._V1_SX360_.jpg"
  },
  "close encounters::1977": {
    "imdbId": "tt0075860",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjM1NjE5NjQxN15BMl5BanBnXkFtZTgwMjYzMzQxMDE@._V1_SX360_.jpg"
  },
  "minority report::2002": {
    "imdbId": "tt0181689",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYTdmNzM3YzItZTRkYS00MTY5LTg4ZmItNjFmNTk2N2Q2NmNlXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "shrek::2001": {
    "imdbId": "tt0126029",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BN2FkMTRkNTUtYTI0NC00ZjI4LWI5MzUtMDFmOGY0NmU2OGY1XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "lord of the rings: fellowship::2001": {
    "imdbId": "tt0120737",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNzIxMDQ2YTctNDY4MC00ZTRhLTk4ODQtMTVlOWY4NTdiYmMwXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "star wars: empire strikes back::1980": {
    "imdbId": "tt0080684",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTkxNGFlNDktZmJkNC00MDdhLTg0MTEtZjZiYWI3MGE5NWIwXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "mean girls::2004": {
    "imdbId": "tt0377092",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjE1MDQ4MjI1OV5BMl5BanBnXkFtZTcwNzcwODAzMw@@._V1_SX360_.jpg"
  },
  "paprika::2006": {
    "imdbId": "tt0851578",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZGJkYjkyMDUtM2U3ZC00NDM3LWI0MzItZjU5MmYwYjg2YmIwXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "metropolis::1927": {
    "imdbId": "tt0017136",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMjhjMGYyMjAtMzJkYy00NzhlLWIwY2MtMWQ2ODIxZDUyOGYyXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "superbad::2007": {
    "imdbId": "tt0829482",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNjk0MzdlZGEtNTRkOC00ZDRiLWJkYjAtMzUzYTRiNzk1YTViXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "forrest gump::1994": {
    "imdbId": "tt0109830",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNDYwNzVjMTItZmU5YS00YjQ5LTljYjgtMjY2NDVmYWMyNWFmXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "little miss sunshine::2006": {
    "imdbId": "tt0449059",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTgzNTgzODU0NV5BMl5BanBnXkFtZTcwMjEyMjMzMQ@@._V1_SX360_.jpg"
  },
  "finding nemo::2003": {
    "imdbId": "tt0266543",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTc5NjExNTA5OV5BMl5BanBnXkFtZTYwMTQ0ODY2._V1_SX360_.jpg"
  },
  "the lion king::1994": {
    "imdbId": "tt0110357",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZGRiZDZhZjItM2M3ZC00Y2IyLTk3Y2MtMWY5YjliNDFkZTJlXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "the incredibles::2004": {
    "imdbId": "tt0317705",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTY5OTU0OTc2NV5BMl5BanBnXkFtZTcwMzU4MDcyMQ@@._V1_SX360_.jpg"
  },
  "harry potter: prisoner of azkaban::2004": {
    "imdbId": "tt0304141",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTY4NTIwODg0N15BMl5BanBnXkFtZTcwOTc0MjEzMw@@._V1_SX360_.jpg"
  },
  "the devil wears prada::2006": {
    "imdbId": "tt0458352",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BOWM3NTI3YWEtYjJmMy00M2U5LWI1NzEtZWM3ZDY2ZWNjOGRiXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "inglourious basterds::2009": {
    "imdbId": "tt0361748",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BODZhMWJlNjYtNDExNC00MTIzLTllM2ItOGQ2NGVjNDQ3MzkzXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "hot fuzz::2007": {
    "imdbId": "tt0425112",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BYjFkZTkzZTQtNjM1ZS00M2EyLWE3MTAtMmY5Yzk0NTc0NDc3XkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "school of rock::2003": {
    "imdbId": "tt0332379",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BOTg2NDU4Mjg2NV5BMl5BanBnXkFtZTgwNjQ0MDIyMDI@._V1_SX360_.jpg"
  },
  "catch me if you can::2002": {
    "imdbId": "tt0264464",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMTY5MzYzNjc5NV5BMl5BanBnXkFtZTYwNTUyNTc2._V1_SX360_.jpg"
  },
  "pirates of the caribbean::2003": {
    "imdbId": "tt0325980",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNDhlMzEyNzItMTA5Mi00YWRhLThlNTktYTQyMTA0MDIyNDEyXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "ocean’s eleven::2001": {
    "imdbId": "tt0240772",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BMmNhZDkxYTgtMDM3ZC00NTQ3LWFjZTUtNzc1Y2QyNWZjNDRmXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "legally blonde::2001": {
    "imdbId": "tt0250494",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNTEyNjUwMTkxMV5BMl5BanBnXkFtZTcwNjk0NDk0NA@@._V1_SX360_.jpg"
  },
  "napoleon dynamite::2004": {
    "imdbId": "tt0374900",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNjYwNTA3MDIyMl5BMl5BanBnXkFtZTYwMjIxNjA3._V1_SX360_.jpg"
  },
  "almost famous::2000": {
    "imdbId": "tt0181875",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZGFmNDQzOTItOGZkNS00NjFkLWE4MjQtNmRjMjNlMjg3YzdiXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "kill bill: vol. 1::2003": {
    "imdbId": "tt0266697",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BZmMyYzJlZmYtY2I3NC00NjAyLTkyZWItZjdjZDI1YTYyYTEwXkEyXkFqcGc@._V1_SX360_.jpg"
  },
  "up::2009": {
    "imdbId": "tt1049413",
    "posterUrl": "https://m.media-amazon.com/images/M/MV5BNmI1ZTc5MWMtMDYyOS00ZDc2LTkzOTAtNjQ4NWIxNjYyNDgzXkEyXkFqcGc@._V1_SX360_.jpg"
  }
};

export function getPresetPosterForMovie(title: string, year?: string): PresetPosterEntry | undefined {
  if (!title) return undefined;
  const cleanTitle = title.trim().toLowerCase();
  if (year) {
    const exact = IMDB_PRESET_POSTERS[`${cleanTitle}::${year.trim()}`];
    if (exact) return exact;
  }
  const prefix = `${cleanTitle}::`;
  for (const [k, v] of Object.entries(IMDB_PRESET_POSTERS)) {
    if (k.startsWith(prefix)) return v;
  }
  return undefined;
}
