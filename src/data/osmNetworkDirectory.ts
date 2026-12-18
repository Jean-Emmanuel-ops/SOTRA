// Données réelles d'itinéraires et terminus SOTRA Abidjan issues d'OpenStreetMap (Overpass API)
export interface OsmBusLineSummary {
  ref: string;
  num: number;
  variants: Array<{ from: string; to: string; osmId: number }>;
}

export const OSM_ABIDJAN_BUS_LINES: OsmBusLineSummary[] = [
  {
    "ref": "02",
    "num": 2,
    "variants": [
      {
        "from": "Gare Marcory",
        "to": "Cité Fairmont",
        "osmId": 10192050
      },
      {
        "from": "Cité Fairmont",
        "to": "Gare Marcory",
        "osmId": 10192310
      }
    ]
  },
  {
    "ref": "03",
    "num": 3,
    "variants": [
      {
        "from": "Koumassi Cité Langouste",
        "to": "Gare Nord",
        "osmId": 10248233
      },
      {
        "from": "Gare Nord",
        "to": "Koumassi Cité Langouste",
        "osmId": 10248234
      }
    ]
  },
  {
    "ref": "04",
    "num": 4,
    "variants": [
      {
        "from": "Gare Marcory",
        "to": "Terminus Attecoube",
        "osmId": 10186314
      },
      {
        "from": "Terminus Attecoube",
        "to": "Gare Marcory",
        "osmId": 10188362
      }
    ]
  },
  {
    "ref": "05",
    "num": 5,
    "variants": [
      {
        "from": "Koumassi Nord-Est",
        "to": "Cité Administrative",
        "osmId": 10228019
      },
      {
        "from": "Cité Administrative",
        "to": "Koumassi Nord-Est",
        "osmId": 10228185
      }
    ]
  },
  {
    "ref": "06",
    "num": 6,
    "variants": [
      {
        "from": "Aéroport",
        "to": "Gare Sud",
        "osmId": 5985015
      },
      {
        "from": "Gare Sud",
        "to": "Aéroport",
        "osmId": 5986717
      }
    ]
  },
  {
    "ref": "07",
    "num": 7,
    "variants": [
      {
        "from": "Gare Marcory",
        "to": "Vridi Cité",
        "osmId": 10199196
      },
      {
        "from": "Vridi Cité",
        "to": "Gare Marcory",
        "osmId": 10201144
      }
    ]
  },
  {
    "ref": "08",
    "num": 8,
    "variants": [
      {
        "from": "Gare Nord",
        "to": "Abobo Akeikoi",
        "osmId": 10241117
      },
      {
        "from": "Abobo Akeikoi",
        "to": "Gare Nord",
        "osmId": 10241118
      }
    ]
  },
  {
    "ref": "10",
    "num": 10,
    "variants": [
      {
        "from": "Gare Sud",
        "to": "Gare nord",
        "osmId": 10231464
      },
      {
        "from": "Gare Nord",
        "to": "Gare Sud",
        "osmId": 10231839
      }
    ]
  },
  {
    "ref": "11",
    "num": 11,
    "variants": [
      {
        "from": "Koumassi Mesano",
        "to": "Adjamé Liberté",
        "osmId": 10217853
      },
      {
        "from": "Adjamé Liberté",
        "to": "Koumassi Mesano",
        "osmId": 10217854
      },
      {
        "from": "Koumassi Mesano",
        "to": "Gare Nord",
        "osmId": 10232987
      },
      {
        "from": "Gare Nord",
        "to": "Koumassi Mesano",
        "osmId": 10408844
      }
    ]
  },
  {
    "ref": "12",
    "num": 12,
    "variants": [
      {
        "from": "Terminus Port-Bouët Phare",
        "to": "Gare Nord",
        "osmId": 10240685
      },
      {
        "from": "Gare Nord",
        "to": "Terminus Port-Bouët Phare",
        "osmId": 10465083
      }
    ]
  },
  {
    "ref": "13",
    "num": 13,
    "variants": [
      {
        "from": "Adjamé liberté",
        "to": "Gare Koumassi",
        "osmId": 10188868
      },
      {
        "from": "Gare Koumassi",
        "to": "Adjamé Liberté",
        "osmId": 10189025
      },
      {
        "from": "Gare Nord",
        "to": "Gare Koumassi",
        "osmId": 10266010
      },
      {
        "from": "Gare Koumassi",
        "to": "Gare Nord",
        "osmId": 10266156
      }
    ]
  },
  {
    "ref": "14",
    "num": 14,
    "variants": [
      {
        "from": "Gare Marcory",
        "to": "Terminus Williamsville",
        "osmId": 10190158
      },
      {
        "from": "Terminus Williamsville",
        "to": "Gare Marcory",
        "osmId": 10191926
      }
    ]
  },
  {
    "ref": "15",
    "num": 15,
    "variants": [
      {
        "from": "Gare Sud",
        "to": "Gare Abobo",
        "osmId": 9589445
      },
      {
        "from": "Gare Abobo",
        "to": "Gare Sud",
        "osmId": 9589446
      }
    ]
  },
  {
    "ref": "16",
    "num": 16,
    "variants": [
      {
        "from": "Gare Nord",
        "to": "Djibi Village",
        "osmId": 10228045
      },
      {
        "from": "Djibi Village",
        "to": "Gare Nord",
        "osmId": 10228046
      }
    ]
  },
  {
    "ref": "17",
    "num": 17,
    "variants": [
      {
        "from": "Port de Pêche",
        "to": "Anani",
        "osmId": 10256955
      },
      {
        "from": "Anani",
        "to": "Port de Pêche",
        "osmId": 10257084
      },
      {
        "from": "Vridi Canal",
        "to": "Gonzagueville",
        "osmId": 10301058
      },
      {
        "from": "Gonzagueville",
        "to": "Vridi Canal",
        "osmId": 10301059
      }
    ]
  },
  {
    "ref": "18",
    "num": 18,
    "variants": [
      {
        "from": "Centre Pilote Port-Bouët",
        "to": "Gare Sud",
        "osmId": 10265825
      },
      {
        "from": "Gare Sud",
        "to": "Centre Pilote Port-Bouët",
        "osmId": 10265826
      }
    ]
  },
  {
    "ref": "19",
    "num": 19,
    "variants": [
      {
        "from": "Gare Nord",
        "to": "Vridi Iran",
        "osmId": 10230293
      },
      {
        "from": "Vridi Iran",
        "to": "Gare Nord",
        "osmId": 10230474
      }
    ]
  },
  {
    "ref": "20",
    "num": 20,
    "variants": [
      {
        "from": "Gare Sud",
        "to": "Micao Zone Industrielle",
        "osmId": 10192152
      },
      {
        "from": "Micao Zone Industrielle",
        "to": "Gare Sud",
        "osmId": 10192285
      },
      {
        "from": "Cité ADO Zone Industrielle",
        "to": "Gare Sud",
        "osmId": 12834948
      },
      {
        "from": "Gare Sud",
        "to": "Cité ADO Zone Industrielle",
        "osmId": 12834949
      }
    ]
  },
  {
    "ref": "21",
    "num": 21,
    "variants": [
      {
        "from": "CHU Treichville",
        "to": "École Nationale de Police",
        "osmId": 10261636
      },
      {
        "from": "École Nationale de Police",
        "to": "CHU Treichville",
        "osmId": 10261866
      }
    ]
  },
  {
    "ref": "22",
    "num": 22,
    "variants": [
      {
        "from": "Gare Nord",
        "to": "Cinéma Entente Treichville",
        "osmId": 10225401
      },
      {
        "from": "Cinéma Entente Treichville",
        "to": "Gare Nord",
        "osmId": 10225665
      }
    ]
  },
  {
    "ref": "23",
    "num": 23,
    "variants": [
      {
        "from": "Vridi Canal",
        "to": "Gare Koumassi",
        "osmId": 10257678
      },
      {
        "from": "Gare Koumassi",
        "to": "Vridi Canal",
        "osmId": 10257967
      }
    ]
  },
  {
    "ref": "24",
    "num": 24,
    "variants": [
      {
        "from": "Koumassi Nord-Est",
        "to": "CPMA Vridi",
        "osmId": 10241607
      },
      {
        "from": "CPMA Vridi",
        "to": "Koumassi Nord-Est",
        "osmId": 10241608
      }
    ]
  },
  {
    "ref": "25",
    "num": 25,
    "variants": [
      {
        "from": "Hôtel de ville Plateau",
        "to": "Koumassi Sicogi",
        "osmId": 10234048
      },
      {
        "from": "Koumassi Sicogi",
        "to": "Hôtel de Ville Plateau",
        "osmId": 10234830
      }
    ]
  },
  {
    "ref": "26",
    "num": 26,
    "variants": [
      {
        "from": "Gare Koumassi",
        "to": "Gare Nord",
        "osmId": 10266644
      },
      {
        "from": "Gare Nord",
        "to": "Gare Koumassi",
        "osmId": 10266645
      }
    ]
  },
  {
    "ref": "27",
    "num": 27,
    "variants": [
      {
        "from": "Yopougon Niangon Sud à gauche",
        "to": "Gare Sud",
        "osmId": 10212291
      },
      {
        "from": "Gare Sud",
        "to": "Yopougon Niangon Sud à gauche",
        "osmId": 10212292
      }
    ]
  },
  {
    "ref": "28",
    "num": 28,
    "variants": [
      {
        "from": "Gare Sud",
        "to": "Riviéra M'pouto",
        "osmId": 10235432
      },
      {
        "from": "Riviéra M'pouto",
        "to": "Gare Sud",
        "osmId": 10235565
      },
      {
        "from": "Terminus Riviéra 2",
        "to": "Gare Sud",
        "osmId": 10261631
      },
      {
        "from": "Gare Sud",
        "to": "Terminus Riviéra 2",
        "osmId": 10261632
      }
    ]
  },
  {
    "ref": "29",
    "num": 29,
    "variants": [
      {
        "from": "Port-Bouet derrière warf",
        "to": "Gare Nord",
        "osmId": 10301477
      },
      {
        "from": "Gare Nord",
        "to": "Port-Bouet derrière warf",
        "osmId": 10366136
      }
    ]
  },
  {
    "ref": "30",
    "num": 30,
    "variants": [
      {
        "from": "Gare Sud",
        "to": "Yopougon Kouté",
        "osmId": 10212447
      },
      {
        "from": "Yopougon Kouté",
        "to": "Gare Sud",
        "osmId": 10213300
      }
    ]
  },
  {
    "ref": "31",
    "num": 31,
    "variants": [
      {
        "from": "Commissariat du Port",
        "to": "Koumassi Alliodan",
        "osmId": 10266862
      },
      {
        "from": "Koumassi Alliodan",
        "to": "Commissariat du Port",
        "osmId": 10266863
      }
    ]
  },
  {
    "ref": "32",
    "num": 32,
    "variants": [
      {
        "from": "Commissariat du Port",
        "to": "Koumassi Akromiabla",
        "osmId": 10267034
      },
      {
        "from": "Koumassi Akromiabla",
        "to": "Commissariat du Port",
        "osmId": 10267035
      }
    ]
  },
  {
    "ref": "33",
    "num": 33,
    "variants": [
      {
        "from": "Gare Sud",
        "to": "Koumassi Akromiabla",
        "osmId": 10270239
      },
      {
        "from": "Koumassi Akromiabla",
        "to": "Gare Sud",
        "osmId": 10270240
      }
    ]
  },
  {
    "ref": "34",
    "num": 34,
    "variants": [
      {
        "from": "Yopougon Gesco",
        "to": "Cité Administrative",
        "osmId": 10270988
      },
      {
        "from": "Cité Administrative",
        "to": "Yopougon Gesco",
        "osmId": 10398565
      }
    ]
  },
  {
    "ref": "35",
    "num": 35,
    "variants": [
      {
        "from": "Angré Gobelet",
        "to": "Gare Nord",
        "osmId": 10241429
      },
      {
        "from": "Gare Nord",
        "to": "Angré Gobelet",
        "osmId": 10241587
      }
    ]
  },
  {
    "ref": "36",
    "num": 36,
    "variants": [
      {
        "from": "Yopougon Abobo Doumé",
        "to": "Gare Nord",
        "osmId": 10241190
      },
      {
        "from": "Gare Nord",
        "to": "Yopougon Abobo Doumé",
        "osmId": 10241220
      }
    ]
  },
  {
    "ref": "37",
    "num": 37,
    "variants": [
      {
        "from": "Gare Sud",
        "to": "Yopougon Camp Militaire",
        "osmId": 10173633
      },
      {
        "from": "Yopougon Camp Militaire",
        "to": "Gare Sud",
        "osmId": 10173634
      }
    ]
  },
  {
    "ref": "38",
    "num": 38,
    "variants": [
      {
        "from": "Yopougon Micao",
        "to": "Yopougon Koweït",
        "osmId": 10279856
      },
      {
        "from": "Yopougon Koweït",
        "to": "Yopougon Micao",
        "osmId": 10279857
      }
    ]
  },
  {
    "ref": "39",
    "num": 39,
    "variants": [
      {
        "from": "Gare Sud",
        "to": "Niangon Sud à droite",
        "osmId": 10199867
      },
      {
        "from": "Niangon Sud à droite",
        "to": "Gare Sud",
        "osmId": 10199984
      }
    ]
  },
  {
    "ref": "40",
    "num": 40,
    "variants": [
      {
        "from": "Gare Sud",
        "to": "Yopougon Kouté",
        "osmId": 10213429
      },
      {
        "from": "Yopougon Kouté",
        "to": "Gare Sud",
        "osmId": 10213430
      }
    ]
  },
  {
    "ref": "41",
    "num": 41,
    "variants": [
      {
        "from": "Riviéra M'pouto",
        "to": "Adjamé Liberté",
        "osmId": 10265922
      },
      {
        "from": "Adjamé Liberté",
        "to": "Riviéra M'pouto",
        "osmId": 10265923
      }
    ]
  },
  {
    "ref": "42",
    "num": 42,
    "variants": [
      {
        "from": "Abobo Doumé",
        "to": "Yopougon Sideci",
        "osmId": 10206968
      },
      {
        "from": "Yopougon Sideci",
        "to": "Abobo Doumé",
        "osmId": 10241038
      }
    ]
  },
  {
    "ref": "43",
    "num": 43,
    "variants": [
      {
        "from": "Gare Nord",
        "to": "Yopougon Kouté",
        "osmId": 10220178
      },
      {
        "from": "Yopougon Kouté",
        "to": "Gare Nord",
        "osmId": 10220179
      }
    ]
  },
  {
    "ref": "44",
    "num": 44,
    "variants": [
      {
        "from": "Abobo Doumé",
        "to": "Yopougon Cité Verte",
        "osmId": 10220244
      },
      {
        "from": "Yopougon Cité Verte",
        "to": "Abobo Doumé",
        "osmId": 10220282
      }
    ]
  },
  {
    "ref": "45",
    "num": 45,
    "variants": [
      {
        "from": "Gare Nord",
        "to": "Abobo PK18",
        "osmId": 10187868
      },
      {
        "from": "Abobo PK18",
        "to": "Gare Nord",
        "osmId": 10188094
      }
    ]
  },
  {
    "ref": "46",
    "num": 46,
    "variants": [
      {
        "from": "Yopougon Sideci",
        "to": "Cité Administrative",
        "osmId": 10256124
      },
      {
        "from": "Cité Administrative",
        "to": "Yopougon Sideci",
        "osmId": 10256310
      }
    ]
  },
  {
    "ref": "47",
    "num": 47,
    "variants": [
      {
        "from": "Abobo Doumé",
        "to": "Yopougon Attié",
        "osmId": 10211802
      },
      {
        "from": "Yopougon Attié",
        "to": "Abobo Doumé",
        "osmId": 10212283
      }
    ]
  },
  {
    "ref": "48",
    "num": 48,
    "variants": [
      {
        "from": "Abobo Gendarmerie",
        "to": "Saint Jean",
        "osmId": 10301546
      },
      {
        "from": "Saint Jean",
        "to": "Abobo Gendarmerie",
        "osmId": 10301547
      }
    ]
  },
  {
    "ref": "49",
    "num": 49,
    "variants": [
      {
        "from": "Gare Abobo",
        "to": "Gare Campus",
        "osmId": 10191847
      },
      {
        "from": "Gare Campus",
        "to": "Gare Abobo",
        "osmId": 10191923
      }
    ]
  },
  {
    "ref": "50",
    "num": 50,
    "variants": [
      {
        "from": "Koumassi Terminus Sicogi",
        "to": "Gare Nord",
        "osmId": 10271086
      },
      {
        "from": "Gare Nord",
        "to": "Koumassi Terminus Sicogi",
        "osmId": 10271087
      }
    ]
  },
  {
    "ref": "51",
    "num": 51,
    "variants": [
      {
        "from": "Terminus Sagbé",
        "to": "Cité Administrative",
        "osmId": 10256166
      },
      {
        "from": "Cité Administrative",
        "to": "Terminus Sagbé",
        "osmId": 10256269
      }
    ]
  },
  {
    "ref": "52",
    "num": 52,
    "variants": [
      {
        "from": "Abobo Sagbé",
        "to": "Campus Cocody",
        "osmId": 10246873
      },
      {
        "from": "Campus Cocody",
        "to": "Abobo Sagbé",
        "osmId": 10300807
      }
    ]
  },
  {
    "ref": "53",
    "num": 53,
    "variants": [
      {
        "from": "Vridi Cité",
        "to": "Gare Campus",
        "osmId": 10246194
      },
      {
        "from": "Gonzagueville",
        "to": "Gare Campus",
        "osmId": 10246442
      },
      {
        "from": "Gare Campus",
        "to": "Gonzagueville",
        "osmId": 10246443
      },
      {
        "from": "Gare Campus",
        "to": "Vridi Cité",
        "osmId": 10257356
      }
    ]
  },
  {
    "ref": "54",
    "num": 54,
    "variants": [
      {
        "from": "Abobo Gendarmerie",
        "to": "Cité Administrative",
        "osmId": 10206109
      },
      {
        "from": "Cité Administrative",
        "to": "Abobo Gendarmerie",
        "osmId": 10206280
      }
    ]
  },
  {
    "ref": "56",
    "num": 56,
    "variants": [
      {
        "from": "Koumassi Nord-Est",
        "to": "CHU de Cocody",
        "osmId": 10228331
      },
      {
        "from": "CHU de Cocody",
        "to": "Koumassi Nord-Est",
        "osmId": 10228619
      }
    ]
  },
  {
    "ref": "58",
    "num": 58,
    "variants": [
      {
        "from": "Adjamé Liberté",
        "to": "Vridi Port de Pêche",
        "osmId": 10216194
      },
      {
        "from": "Vridi Port de Pêche",
        "to": "Adjamé Liberté",
        "osmId": 10216365
      }
    ]
  },
  {
    "ref": "59",
    "num": 59,
    "variants": [
      {
        "from": "Gare Nord",
        "to": "CHU Treichville",
        "osmId": 10228893
      },
      {
        "from": "CHU Treichville",
        "to": "Gare Nord",
        "osmId": 10228982
      }
    ]
  },
  {
    "ref": "60",
    "num": 60,
    "variants": [
      {
        "from": "Terminus Mairie Anyama",
        "to": "Abobo Gendarmerie",
        "osmId": 10215675
      },
      {
        "from": "Abobo Gendarmerie",
        "to": "Mairie Anyama",
        "osmId": 10215676
      }
    ]
  },
  {
    "ref": "61",
    "num": 61,
    "variants": [
      {
        "from": "Abobo Pharmacie la Me",
        "to": "Ebimpe",
        "osmId": 10247372
      },
      {
        "from": "Ebimpe",
        "to": "Abobo Pharmacie la Me",
        "osmId": 10267754
      }
    ]
  },
  {
    "ref": "64",
    "num": 64,
    "variants": [
      {
        "from": "Gare Nord",
        "to": "Cocody Blockausso",
        "osmId": 10190187
      },
      {
        "from": "Cocody Blockausso",
        "to": "Gare Nord",
        "osmId": 10190353
      }
    ]
  },
  {
    "ref": "67",
    "num": 67,
    "variants": [
      {
        "from": "Gare Lagunaire Treichville",
        "to": "Gonzagueville",
        "osmId": 10241994
      },
      {
        "from": "Gonzagueville",
        "to": "Gare Lagunaire Treichville",
        "osmId": 10242016
      },
      {
        "from": "Anani",
        "to": "Gare Lagunaire Treichville",
        "osmId": 10246091
      },
      {
        "from": "Gare Lagunaire Treichville",
        "to": "Anani",
        "osmId": 10246092
      }
    ]
  },
  {
    "ref": "68",
    "num": 68,
    "variants": [
      {
        "from": "Gare Koumassi",
        "to": "Anani",
        "osmId": 10247520
      },
      {
        "from": "Anani",
        "to": "Gare Koumassi",
        "osmId": 10247521
      }
    ]
  },
  {
    "ref": "75",
    "num": 75,
    "variants": [
      {
        "from": "Cité Administrative",
        "to": "Abobo Baoulé",
        "osmId": 10228284
      },
      {
        "from": "Abobo Baoulé",
        "to": "Cité Administrative",
        "osmId": 10228285
      }
    ]
  },
  {
    "ref": "76",
    "num": 76,
    "variants": [
      {
        "from": "Cité Administrative",
        "to": "Abobo PK18",
        "osmId": 10241379
      },
      {
        "from": "Abobo PK18",
        "to": "Cité Administrative",
        "osmId": 10241380
      }
    ]
  },
  {
    "ref": "77",
    "num": 77,
    "variants": [
      {
        "from": "Micao Zone Industrielle",
        "to": "Abobo Gendarmerie",
        "osmId": 10240674
      },
      {
        "from": "Abobo Gendarmerie",
        "to": "Micao Zone Industrielle",
        "osmId": 10240675
      },
      {
        "from": "Carrefour Zone",
        "to": "Abobo Gendarmerie",
        "osmId": 10289374
      },
      {
        "from": "Abobo Gendarmerie",
        "to": "Carrefour Zone",
        "osmId": 10289375
      }
    ]
  },
  {
    "ref": "78",
    "num": 78,
    "variants": [
      {
        "from": "Riviéra M'badon",
        "to": "Gare Nord",
        "osmId": 10260742
      },
      {
        "from": "Gare Nord",
        "to": "Riviéra M'badon",
        "osmId": 10260867
      }
    ]
  },
  {
    "ref": "79",
    "num": 79,
    "variants": [
      {
        "from": "Abobo Gendarmerie",
        "to": "Adjamé Liberté",
        "osmId": 10189317
      },
      {
        "from": "Adjamé Liberté",
        "to": "Abobo Gendarmerie",
        "osmId": 10189318
      }
    ]
  },
  {
    "ref": "80",
    "num": 80,
    "variants": [
      {
        "from": "Abobo Biabou",
        "to": "CHU Angré",
        "osmId": 10215243
      },
      {
        "from": "CHU Angré",
        "to": "Abobo Biabou",
        "osmId": 10215244
      }
    ]
  },
  {
    "ref": "81",
    "num": 81,
    "variants": [
      {
        "from": "Terminus Angré",
        "to": "Gare Nord",
        "osmId": 10238033
      },
      {
        "from": "Gare Nord",
        "to": "Terminus Angré",
        "osmId": 10238034
      }
    ]
  },
  {
    "ref": "82",
    "num": 82,
    "variants": [
      {
        "from": "Terminus Angré",
        "to": "Gare Sud",
        "osmId": 10228638
      },
      {
        "from": "Gare Sud",
        "to": "Terminus Angré",
        "osmId": 10228639
      }
    ]
  },
  {
    "ref": "83",
    "num": 83,
    "variants": [
      {
        "from": "Gare Nord",
        "to": "École de Police",
        "osmId": 10229085
      },
      {
        "from": "Ecole de Police",
        "to": "Gare Nord",
        "osmId": 10229117
      },
      {
        "from": "Gare Nord",
        "to": "Riviéra Sogefiha",
        "osmId": 10229774
      },
      {
        "from": "Riviéra Sogefiha",
        "to": "Gare Nord",
        "osmId": 10230044
      }
    ]
  },
  {
    "ref": "84",
    "num": 84,
    "variants": [
      {
        "from": "Cocody Blockausso",
        "to": "Gare Nord",
        "osmId": 10211370
      },
      {
        "from": "Gare Nord",
        "to": "Cococdy Blockausso",
        "osmId": 10211371
      }
    ]
  },
  {
    "ref": "85",
    "num": 85,
    "variants": [
      {
        "from": "Yopougon Kouté",
        "to": "Gare Campus",
        "osmId": 10200076
      },
      {
        "from": "Gare Campus",
        "to": "Yopougon Kouté",
        "osmId": 10201097
      },
      {
        "from": "Yopougon Phalènes",
        "to": "Gare Campus",
        "osmId": 10206587
      },
      {
        "from": "Gare Campus",
        "to": "Yopougon Phalènes",
        "osmId": 10206679
      }
    ]
  },
  {
    "ref": "86",
    "num": 86,
    "variants": [
      {
        "from": "Akouédo Village",
        "to": "Gare Nord",
        "osmId": 10291301
      },
      {
        "from": "Gare Nord",
        "to": "Akouédo Village",
        "osmId": 10291302
      }
    ]
  },
  {
    "ref": "87",
    "num": 87,
    "variants": [
      {
        "from": "Terminus Bingerville",
        "to": "Carrefour la Vie",
        "osmId": 10261220
      },
      {
        "from": "Carrefour la Vie",
        "to": "Terminus Bingerville",
        "osmId": 10261221
      }
    ]
  },
  {
    "ref": "90",
    "num": 90,
    "variants": [
      {
        "from": "CHU Angré",
        "to": "Cocody Blockausso",
        "osmId": 10211822
      },
      {
        "from": "Cocody Blockausso",
        "to": "CHU Angré",
        "osmId": 10211823
      },
      {
        "from": "Cocody Blockausso",
        "to": "Cocody Angré Djibi",
        "osmId": 12806005
      },
      {
        "from": "Cocody Angré Djibi",
        "to": "Cocody Blockausso",
        "osmId": 12806048
      }
    ]
  },
  {
    "ref": "91",
    "num": 91,
    "variants": [
      {
        "from": "Gare Sud",
        "to": "Adjamé Liberté",
        "osmId": 10087879
      },
      {
        "from": "Adjamé Liberté",
        "to": "Gare Sud",
        "osmId": 10213485
      }
    ]
  },
  {
    "ref": "92",
    "num": 92,
    "variants": [
      {
        "from": "Gare Koumassi",
        "to": "Gare Nord",
        "osmId": 10220806
      },
      {
        "from": "Gare Nord",
        "to": "Koumassi Nord-Est",
        "osmId": 10233895
      }
    ]
  },
  {
    "ref": "94",
    "num": 94,
    "variants": [
      {
        "from": "Gare Marcory",
        "to": "Cocody Blockausso",
        "osmId": 10213165
      },
      {
        "from": "Cocody Blockausso",
        "to": "Gare Marcory",
        "osmId": 10213166
      }
    ]
  },
  {
    "ref": "201",
    "num": 201,
    "variants": [
      {
        "from": "Hôtel de Ville",
        "to": "Abobo PK18",
        "osmId": 10246666
      },
      {
        "from": "Abobo PK18",
        "to": "Hôtel de Ville",
        "osmId": 10291017
      }
    ]
  },
  {
    "ref": "203",
    "num": 203,
    "variants": [
      {
        "from": "Gare Abobo",
        "to": "Gare Sud",
        "osmId": 10246745
      },
      {
        "from": "Gare Sud",
        "to": "Gare Abobo",
        "osmId": 10290940
      }
    ]
  },
  {
    "ref": "205",
    "num": 205,
    "variants": [
      {
        "from": "Gare Sud",
        "to": "Angré Djibi",
        "osmId": 10247974
      },
      {
        "from": "Angré Djibi",
        "to": "Gare Sud",
        "osmId": 10362403
      }
    ]
  },
  {
    "ref": "206",
    "num": 206,
    "variants": [
      {
        "from": "Hôtel de ville",
        "to": "Yopougon Kouté",
        "osmId": 10211654
      },
      {
        "from": "Yopougon Kouté",
        "to": "Hôtel de ville",
        "osmId": 10212059
      },
      {
        "from": "Hôtel de ville",
        "to": "Saint André",
        "osmId": 10291226
      },
      {
        "from": "Saint André",
        "to": "Hôtel de Ville",
        "osmId": 10291227
      }
    ]
  },
  {
    "ref": "209",
    "num": 209,
    "variants": [
      {
        "from": "Yopougon Gandhi",
        "to": "Gare Sud",
        "osmId": 10235278
      },
      {
        "from": "Gare Sud",
        "to": "Yopougon Gandhi",
        "osmId": 10235279
      }
    ]
  },
  {
    "ref": "210",
    "num": 210,
    "variants": [
      {
        "from": "Cocody SCI Les Rosiers",
        "to": "Gare Sud",
        "osmId": 10271255
      },
      {
        "from": "Gare Sud",
        "to": "Cocody SCI Les Rosiers",
        "osmId": 10271256
      }
    ]
  },
  {
    "ref": "211",
    "num": 211,
    "variants": [
      {
        "from": "Terminus Gonzagueville",
        "to": "Cité Administrative",
        "osmId": 10286456
      },
      {
        "from": "Cité Administrative",
        "to": "Terminus Gonzagueville",
        "osmId": 10286457
      }
    ]
  },
  {
    "ref": "212",
    "num": 212,
    "variants": [
      {
        "from": "Gare Sud",
        "to": "Niangon Sud à Droite",
        "osmId": 10286234
      },
      {
        "from": "Niangon Sud à droite",
        "to": "Gare Sud",
        "osmId": 10286235
      }
    ]
  },
  {
    "ref": "610",
    "num": 610,
    "variants": [
      {
        "from": "Bingervile",
        "to": "Adjamé Liberté",
        "osmId": 10233567
      },
      {
        "from": "Adjamé Liberté",
        "to": "Bingerville",
        "osmId": 10233568
      }
    ]
  },
  {
    "ref": "611",
    "num": 611,
    "variants": [
      {
        "from": "CHU Angré",
        "to": "Abobo Gendarmerie",
        "osmId": 10206984
      },
      {
        "from": "Abobo Gendarmerie",
        "to": "CHU Angré",
        "osmId": 10206985
      }
    ]
  },
  {
    "ref": "616",
    "num": 616,
    "variants": [
      {
        "from": "Gare Nord Adjamé",
        "to": "Abatta Village",
        "osmId": 10300547
      },
      {
        "from": "Abatta Village",
        "to": "Gare Nord Adjamé",
        "osmId": 10300548
      }
    ]
  },
  {
    "ref": "701",
    "num": 701,
    "variants": [
      {
        "from": "Angré Château",
        "to": "Terminus 701 km 9",
        "osmId": 10300150
      },
      {
        "from": "Terminus 701 km 9",
        "to": "Angré Château",
        "osmId": 10416163
      }
    ]
  },
  {
    "ref": "702",
    "num": 702,
    "variants": [
      {
        "from": "Cité Eden",
        "to": "Carrefour la Vie",
        "osmId": 8774949
      },
      {
        "from": "Carrefour la Vie",
        "to": "Cité Eden",
        "osmId": 10237484
      }
    ]
  },
  {
    "ref": "704",
    "num": 704,
    "variants": [
      {
        "from": "Abobo Baoulé",
        "to": "Saint Jean",
        "osmId": 10216287
      },
      {
        "from": "Saint Jean",
        "to": "Abobo Baoulé",
        "osmId": 10216414
      },
      {
        "from": "Terminus Saint Jean",
        "to": "Angré Château",
        "osmId": 10235486
      },
      {
        "from": "Angré Château",
        "to": "Terminus Saint Jean",
        "osmId": 10235487
      }
    ]
  },
  {
    "ref": "705",
    "num": 705,
    "variants": [
      {
        "from": "Angré Château",
        "to": "Riviéra 2",
        "osmId": 8778704
      },
      {
        "from": "Riviéra 2",
        "to": "Angré Château",
        "osmId": 10290875
      }
    ]
  },
  {
    "ref": "708",
    "num": 708,
    "variants": [
      {
        "from": "Plateau Gare Sud",
        "to": "Carrefour la Vie",
        "osmId": 10290231
      },
      {
        "from": "Carrefour la Vie",
        "to": "Plateau Gare Sud",
        "osmId": 10290232
      }
    ]
  },
  {
    "ref": "710",
    "num": 710,
    "variants": [
      {
        "from": "Abatta Village",
        "to": "Carrefour la Vie",
        "osmId": 10261980
      },
      {
        "from": "Carrefour la Vie",
        "to": "Abatta Village",
        "osmId": 10262496
      },
      {
        "from": "Terminus Cité des Arts",
        "to": "Terminus Feh Kesse",
        "osmId": 10289987
      },
      {
        "from": "Terminus Feh Kesse",
        "to": "Terminus Cité des Arts",
        "osmId": 10289988
      }
    ]
  },
  {
    "ref": "712",
    "num": 712,
    "variants": [
      {
        "from": "Grand Carrefour Koumassi",
        "to": "Yopougon Saint André",
        "osmId": 10235070
      },
      {
        "from": "Yopougon Saint André",
        "to": "Grand Carrefour Koumassi",
        "osmId": 10235071
      },
      {
        "from": "Grand carrefour Koumassi",
        "to": "Amondji",
        "osmId": 10289747
      },
      {
        "from": "Amondji",
        "to": "Grand carrefour Koumassi",
        "osmId": 10289748
      }
    ]
  },
  {
    "ref": "713",
    "num": 713,
    "variants": [
      {
        "from": "Grand Carrefour Koumassi",
        "to": "Abobo Gendarmerie",
        "osmId": 10240807
      },
      {
        "from": "Abobo Gendarmerie",
        "to": "Grand Carrefour Koumassi",
        "osmId": 10240808
      }
    ]
  },
  {
    "ref": "715",
    "num": 715,
    "variants": [
      {
        "from": "Sococe Deux plateaux",
        "to": "Grand carrefour Koumassi",
        "osmId": 10281559
      },
      {
        "from": "Grand carrefour Koumassi",
        "to": "Sococe Deux plateaux",
        "osmId": 10281560
      }
    ]
  },
  {
    "ref": "716",
    "num": 716,
    "variants": [
      {
        "from": "Cocody Riviéra Palmeraie",
        "to": "Grand Carrefour Koumassi",
        "osmId": 10282979
      },
      {
        "from": "Grand Carrefour Koumassi",
        "to": "Cocody Riviéra Palmeraie",
        "osmId": 10282980
      }
    ]
  },
  {
    "ref": "717",
    "num": 717,
    "variants": [
      {
        "from": "Hôtel de ville",
        "to": "Anani",
        "osmId": 10283600
      },
      {
        "from": "Anani",
        "to": "Hôtel de ville",
        "osmId": 10283601
      }
    ]
  },
  {
    "ref": "718",
    "num": 718,
    "variants": [
      {
        "from": "Gonzagueville",
        "to": "Adjamé Liberté",
        "osmId": 10283794
      },
      {
        "from": "Adjamé Liberté",
        "to": "Gonzagueville",
        "osmId": 10283795
      }
    ]
  },
  {
    "ref": "719",
    "num": 719,
    "variants": [
      {
        "from": "Angré Terminus 81-82",
        "to": "Yopougon Saint André",
        "osmId": 10228994
      },
      {
        "from": "Yopougon Saint André",
        "to": "Angré Terminus 81-82",
        "osmId": 10228995
      }
    ]
  },
  {
    "ref": "720",
    "num": 720,
    "variants": [
      {
        "from": "Yopougon Saint André",
        "to": "Cocody Riviéra Palmeraie",
        "osmId": 10215412
      },
      {
        "from": "Cocody Riviéra Palmeraie",
        "to": "Yopougon Saint André",
        "osmId": 10215599
      }
    ]
  },
  {
    "ref": "721",
    "num": 721,
    "variants": [
      {
        "from": "CHU Treichville",
        "to": "Riviéra Palmeraie",
        "osmId": 10286819
      },
      {
        "from": "Riviéra Palmeraie",
        "to": "CHU Treichville",
        "osmId": 10286820
      }
    ]
  },
  {
    "ref": "726",
    "num": 726,
    "variants": [
      {
        "from": "Gare Sud",
        "to": "Yopougon Attié Terminus 47",
        "osmId": 10280600
      },
      {
        "from": "Yopougon Attié Terminus 47",
        "to": "Gare Sud",
        "osmId": 10280601
      }
    ]
  },
  {
    "ref": "727",
    "num": 727,
    "variants": [
      {
        "from": "Cocody Saint Jean",
        "to": "Yopougon Saint André",
        "osmId": 10228830
      },
      {
        "from": "Yopougon Saint André",
        "to": "Cocody Saint Jean",
        "osmId": 10228831
      }
    ]
  },
  {
    "ref": "728",
    "num": 728,
    "variants": [
      {
        "from": "Yopougon Lubafrique",
        "to": "Ecole de police",
        "osmId": 10434091
      },
      {
        "from": "Ecole de police",
        "to": "Yopougon Lubafrique",
        "osmId": 10434092
      }
    ]
  },
  {
    "ref": "729",
    "num": 729,
    "variants": [
      {
        "from": "Cocody Riviéra Palmeraie",
        "to": "Yopougon Koweït",
        "osmId": 10285981
      },
      {
        "from": "Yopougon Koweït",
        "to": "Cocody Riviéra Palmeraie",
        "osmId": 10285982
      }
    ]
  },
  {
    "ref": "770",
    "num": 770,
    "variants": [
      {
        "from": "Abobo Akeikoi",
        "to": "CHU de Treichville",
        "osmId": 10286386
      },
      {
        "from": "CHU de Treichville",
        "to": "Terminus Akeikoi",
        "osmId": 10286494
      }
    ]
  },
  {
    "ref": "771",
    "num": 771,
    "variants": [
      {
        "from": "Niangon Sud à Droite",
        "to": "Vridi Iran",
        "osmId": 10361921
      },
      {
        "from": "Vridi Iran",
        "to": "Niangon Sud à Droite",
        "osmId": 10362134
      }
    ]
  },
  {
    "ref": "772",
    "num": 772,
    "variants": [
      {
        "from": "Abobo PK18",
        "to": "Vridi Iran",
        "osmId": 10286585
      },
      {
        "from": "Vridi Iran",
        "to": "Abobo PK18",
        "osmId": 10286811
      }
    ]
  },
  {
    "ref": "773",
    "num": 773,
    "variants": [
      {
        "from": "Gare Sud",
        "to": "Bingerville",
        "osmId": 10397197
      },
      {
        "from": "Bingerville",
        "to": "Gare Sud",
        "osmId": 10397198
      }
    ]
  },
  {
    "ref": "775",
    "num": 775,
    "variants": [
      {
        "from": "Angré Château",
        "to": "CHU Treichville",
        "osmId": 10397088
      },
      {
        "from": "CHU Treichville",
        "to": "Angré Château",
        "osmId": 10397089
      }
    ]
  }
];

export function findOsmLineByCode(rawCode: string): OsmBusLineSummary | undefined {
  const clean = rawCode.trim().toUpperCase();
  const numMatch = clean.match(/^(d+)/);
  const num = numMatch ? parseInt(numMatch[1], 10) : null;
  return OSM_ABIDJAN_BUS_LINES.find(
    (l) => l.ref === clean || (num !== null && l.num === num)
  );
}
