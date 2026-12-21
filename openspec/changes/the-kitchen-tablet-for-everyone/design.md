# Design

**Who the screen is for.** The shared screen belongs to nobody, and is used most by the people who have no phone of their
own. So it is built for someone of six standing a metre away: one column per person, the name and face at the top, chore
titles at 21 px or more, a tap target of the whole row, at least 64 px high. There is no separate tick box: the
whole row is the button, its picture on the left, and the picture turns into a tick once the chore is done. A box and a
picture side by side would leave a title of four columns about 110 px. On a tablet in landscape four columns fit;
with more people the columns scroll sideways, never shrink below what can be read.

**No children built in.** Family has no preset children or adults (the principles of the project). So the order is the
home's: whoever manages the home sets it once in Home, by moving faces, and the shared screen follows it. Without an order,
people without an account come first, then the others by name, which in most homes puts the children first without saying
so.

**Requests are not lost, only lower.** They are still answered on the shared screen, by whoever they are for, but from a
line under the columns ("1 request for Ari"), which opens the same card as today. On a phone nothing changes.

**One at a time, for someone else's hands.** On the shared screen, a tap on a face opens One for that person, without a
password: anyone at the tablet could already tick those chores. The order is fixed, the one of Today (time of day first,
then the order the chores were made), because a child learns a sequence; "Later" is not offered there, only Done and "Not
today", which hands the chore back the same way as on a phone. The progress is a row of dots, as now.

**The end.** "All done, Bo" with the face, large, and nothing to collect (with each person's stars on, `chore-points`,
one line under it: Bo's stars of the week). After eight seconds, or a tap, back to everyone.
A sound only if the home turns it on, off by default.

**Pictures.** The same set of drawings the faces use (lucide icons, one stroke, one colour), so the screen stays calm. A
picture is guessed from words of the title in both languages (dishes, bins, plants, cat, dog, bed, teeth, table, laundry,
bath, school bag, homework…); a chore without a match shows the picture of its room, and without a room a plain dot. The
chore form shows the picture and lets anyone change it; the choice is kept with the chore in OpenTodo.

**Not in this change.** Big text everywhere else, the tablet at rest and the dark of night are iteration 4 in PLAN.md.

## Where it lives (was the open question)

Both are text fields of OpenTodo, created the first time they are needed, with the token of the person who sets them, as
dates are: "Picture" ("Immagine") on the chores, which holds the name of a drawing, and "Place" ("Posto") on the entries of
People, which holds 1, 2, 3… A person with an account but no entry in People gets one when the order is set. Nothing is
created until someone chooses a picture or an order. A test against OpenTodo 1.21.1 writes and reads both, and Undo puts
back the order before, or none.

The shared screen cannot set the order: only Home can, on a device of someone who may change people.

## Mock-ups

https://claude.ai/artifact/9KmnRwiacyyy5VEg2Psad5 (private until shared): Today on the kitchen tablet, one at a time
for Bo, the end, the order of people in Home, a chore's picture, and Today as it is in 0.3.0.
