# Terraform Atlas: The Drift Isles

Download the repository from **Code → Download ZIP** and extract it, or clone it with Git. Open `index.html` in a browser and choose **Voyage**. No server, installation, AWS credentials, or network connection is required to play.

Choose a crew role, then light the twin lanterns in Lantern Harbor. A reviewed apply changes the simulated dock; a second plan proves it is stable. The game never executes shell commands or changes real infrastructure.

## The campaign

- Each of the 52 field-guide topics has a hands-on quest. Fill configuration slots, arrange a workflow, or operate a model. Use **Learn the concept first** or your crew tool when stuck.
- Quests on an open island can be played in any order. Completing them opens a multi-stage chapter hurdle. Each cleared stage is a checkpoint; clearing the whole hurdle lights a beacon, awards a relic, and opens the next island.
- Earn 25 XP per new quest and 75 per chapter gate. Rehearsals give no duplicate XP. The first relic unlocks all three crew tools.
- Your draft, next assignment, earned XP progress, and relics survive a reload in the same browser profile. Use **Satchel → Export checkpoint** to carry the campaign to another browser or file location. Import asks before replacing your RPG save.

**Topic map**, **AWS cases**, and **Practice labs** still open the classic learning material, independently of campaign progress. Official reference links and the optional real Terraform examples are separate from the offline game.

## Git and development

The default branch, [`feature/rpg-campaign`](https://github.com/Vkrmx3/terraform-atlas/tree/feature/rpg-campaign), contains the playable campaign. `main` and [`archive/pre-rpg`](https://github.com/Vkrmx3/terraform-atlas/tree/archive/pre-rpg) retain the classic guide. Refresh the browser after switching branches.

Run the campaign progression tests with Node.js:

```powershell
node --test .\tests\voyage.test.cjs
```
