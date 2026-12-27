// What people type. All written for this game.

export type TextType = keyof typeof texts;

/** What the visitor calls them. */
export const typeNames: Record<TextType, string> = { plain: "Plain", office: "Office", picky: "Picky" };

const plain =
	"about above across after again air all also always and animal another answer any around ask away back before " +
	"begin behind best better between big boat book both box bring build busy call carry change city clean clear " +
	"close cold come could day deep desk door down each early earth easy end enough even evening every eye far fast " +
	"feel find fire first follow food for friend from full garden give go good great green ground grow half hand " +
	"happy have hear help here high hill hold home hour house how idea keep kitchen know large last late learn " +
	"leave letter light like listen little long look low make many map maybe milk minute money morning most move " +
	"music name near need never new night now number often once open other our out over page paper people place " +
	"plan play quick read ready road room same school shop short sky sleep slow small song soon start still stone " +
	"story street sun table take talk that the their there thing think time today together tomorrow town train " +
	"travel tree under until walk wall want warm watch water week when where while window winter with word work " +
	"world write year yes you";

export const texts = {
	/** Common words, without capitals or punctuation. Each word is picked on its own. */
	plain: plain.split(" "),

	/** Short lines about work, in lower case. */
	office: [
		"the quick fix is now three weeks old and has its own folder.",
		"we added a loading spinner, and now everyone feels informed.",
		"the button is blue again. nobody will say who won.",
		"somebody named the file final, so there will be more of them.",
		"the test is green, but it looks nervous.",
		"this comment explains the code that used to be here.",
		"the deadline moved, but only towards us.",
		"the printer works, as long as nobody is watching.",
		"we agreed to keep it simple, in eleven separate documents.",
		"the bug went away on its own, so it knows the way back.",
		"the temporary banner just had its second birthday.",
		"please hold while the build thinks about its choices.",
		"the server said no, and then it said it more slowly.",
		"one person understands this script, and they are on holiday.",
		"the design has four shades of grey and one long argument.",
		"we deleted a feature, and only a test complained.",
		"the estimate was two days, not counting the days.",
		"the form has one field, and it still needs a manual.",
		"our new dashboard shows that nobody opens the dashboard.",
		"that error is normal. just close it, like everyone else.",
		"the coffee machine has better uptime than the login page.",
		"the short meeting took so long that we all sat down.",
		"we fixed the typo, and the layout fell over.",
		"the release notes say small improvements, so be careful.",
		"the chat has gone quiet, so the update must be live.",
		"the menu opens when you hover, unless you need it.",
		"every icon was clear to the person who drew it.",
		"somebody asked why we do it this way, and the call went silent.",
		"the folder called old is where the good one lives.",
		"the password rules are longer than the password.",
		"the ticket has no description, only feelings.",
		"moving the logo two pixels took a committee.",
		"the popup asks if you are sure, and now you are not.",
		"offline mode works best with a good connection.",
		"the plan fits on one page if you zoom out far enough.",
		"the mute button is doing the best work in this meeting.",
	],

	/** Capitals, punctuation and a number in every line. */
	picky: [
		"Version 2.0.1 fixes version 2.0.0, which fixed nothing.",
		'"Quick question," they wrote, 14 paragraphs ago.',
		"Room 4B is booked from 9:00 to 9:05, every day, forever.",
		"Error 500 again? At least it's consistent.",
		"Step 1: read the manual. Step 2: admit there is no manual.",
		"The file is called Final-v7 (really), and it isn't.",
		"We have 3 environments: Test, Staging and Hope.",
		"Only 1 of 26 tabs is playing music. Good luck!",
		"\"It's nearly done,\" they said on day 3, day 9 and day 40.",
		"Please reply by 5:00 PM. It is now 5:20 PM.",
		"The 404 page gets more visits than the About page.",
		"Buy 1 licence, get 12 reminders. No, you can't unsubscribe.",
		"Did anyone test this at 320 pixels? Anyone? Hello?",
		"There are 2 buttons: Save, and Save (the old one).",
		"Your password needs 8 letters, 1 number and a short speech.",
		'The call moved to 3:15, then 3:45, then "soon".',
		'Table 6, column 2, row 18: someone typed "yes".',
		"The bug report had 0 steps, 1 blurry photo and 3 exclamation marks!!!",
		"Question 7: are you a robot? Robots, please skip to question 9.",
		"The lift holds 8 people, or 1 desk and 2 opinions.",
		"At 4:59, the Deploy button looked innocent. By 5:01, it didn't.",
		"Chapter 1: It Worked Yesterday. Chapter 2: Today.",
		"Update 1 of 3 needs a restart. So does update 2. Guess what?",
		'Line 88 has a comment: "Don\'t ask." So, of course, we asked.',
		'The survey has 40 questions. Question 1: "Do you have a minute?"',
	],
};
