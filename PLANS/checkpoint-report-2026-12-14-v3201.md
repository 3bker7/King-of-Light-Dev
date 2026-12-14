# V3.201 checkpoint — visit real clothes + level natural terrain (dev only, public V0.07)
Ahmed phone defect: visited clothing not real; other kingdoms terrain not level, nature fake.
Root 1: counts sentinel collision — forest rows `_f{r}` overwritten by pharaonic clothing `_f{i}`, corrupting forest land and clothing flag. Fixed: clothing flag moves to `_h{i}`; old publishes keep forest truth, pharaonic declared unpublished until owner republishes.
Root 2: neighbour patch used full relief inside kingdom, burying/floating buildings/people at y~0. Fixed: kingdom interior level like purchased land, only real sea basin dips; natural relief outside rim.
Tests: v3201 5/5, tsc clean, build green, version gate V3.201. Phone proof owed Ahmed; Mohamed must enter publishing version once for real clothes to publish.
